use std::collections::HashSet;
use std::sync::{Mutex, OnceLock};

use astrobox_ng_wit::astrobox::psys_host::clipboard;
use astrobox_ng_wit::astrobox::psys_host::device::{self, DeviceInfo};
use astrobox_ng_wit::astrobox::psys_host::dialog::{
    self, DialogButton, DialogInfo, DialogStyle, DialogType, FilterConfig, PickConfig,
};
use astrobox_ng_wit::astrobox::psys_host::interconnect;
use astrobox_ng_wit::astrobox::psys_host::register;
use astrobox_ng_wit::astrobox::psys_host::thirdpartyapp;
use astrobox_ng_wit::astrobox::psys_host::timer;
use astrobox_ng_wit::astrobox::psys_host::ui_v3::{
    self, Element, ElementType, Event, FlexDirection,
};
use astrobox_ng_wit::exports::astrobox::psys_plugin::event_v3::{EventType, Guest as EventGuest};
use astrobox_ng_wit::exports::astrobox::psys_plugin::lifecycle::Guest as LifecycleGuest;
use serde_json::{Value, json};

const PACKAGE_NAME: &str = "io.github.o_o1112.bandnotes";
const PROTOCOL_VERSION: u64 = 2;
const DISCOVERY_RETRY_PAYLOAD: &str = "band-notes-discovery";
const MAX_PUSH_BODY_CHARS: usize = 5200;

struct Plugin;

#[derive(Default)]
struct AppState {
    element_id: Option<String>,
    devices: Vec<DeviceInfo>,
    selected_device: Option<String>,
    registered_addrs: HashSet<String>,
    status: String,
    last_summary: String,
    error: Option<String>,
    push_count: u64,
    seq: u64,
    busy: bool,
    backed_up_markdown: String,
    backed_up_count: usize,
}

static STATE: OnceLock<Mutex<AppState>> = OnceLock::new();

fn state() -> &'static Mutex<AppState> {
    STATE.get_or_init(|| {
        Mutex::new(AppState {
            status: "等待穿戴设备连接...".to_string(),
            last_summary: "主应用可纯离线使用；此处可选推送长文或导出备份".to_string(),
            ..Default::default()
        })
    })
}

fn with_state<R>(f: impl FnOnce(&mut AppState) -> R) -> R {
    let mut guard = match state().lock() {
        Ok(g) => g,
        Err(p) => p.into_inner(),
    };
    f(&mut guard)
}

fn render_current() {
    let element_id = with_state(|s| s.element_id.clone());
    if let Some(id) = element_id {
        render(&id);
    }
}

fn label(text: impl Into<String>, color: &str, size: u32) -> Element {
    let text = text.into();
    Element::new(ElementType::P, Some(&text))
        .text_color(color)
        .size(size)
}

fn button(
    text: impl Into<String>,
    event_id: impl Into<String>,
    bg: &str,
    disabled: bool,
) -> Element {
    let text = text.into();
    let mut el = Element::new(ElementType::Button, Some(&text))
        .padding_top(8)
        .padding_bottom(8)
        .padding_left(12)
        .padding_right(12)
        .radius(8)
        .bg(bg)
        .text_color("#FFFFFF")
        .without_default_styles();
    if !disabled {
        el = el.on(Event::Click, &event_id.into());
    } else {
        el = el.disabled();
    }
    el
}

fn render(element_id: &str) {
    let (devices, selected, status, last_summary, error, push_count, backup_count, busy) =
        with_state(|s| {
            (
                s.devices.clone(),
                s.selected_device.clone(),
                s.status.clone(),
                s.last_summary.clone(),
                s.error.clone(),
                s.push_count,
                s.backed_up_count,
                s.busy,
            )
        });

    let header = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Column)
        .gap(4)
        .child(label("腕上便签同步助手（可选配套）", "#FFFFFF", 18))
        .child(label(
            "将手机/电脑长段文字或 TXT/MD 推入手环，或导出手环便签备份",
            "#94A3B8",
            12,
        ));

    let status_card = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Column)
        .gap(4)
        .padding(10)
        .radius(8)
        .bg("#131C2E")
        .width_full()
        .child(label(format!("状态：{status}"), "#38BDF8", 13))
        .child(label(
            format!("已推送：{push_count} 条 · 已缓存备份：{backup_count} 条"),
            "#CBD5E1",
            12,
        ))
        .child(label(last_summary, "#94A3B8", 12));

    let mut dev_box = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Column)
        .gap(6)
        .width_full()
        .child(label("已连接穿戴设备", "#CBD5E1", 13));

    if devices.is_empty() {
        dev_box = dev_box.child(label("未检测到设备，请先在 AstroBox 连接手环或手表", "#64748B", 12));
    } else {
        for (idx, dev) in devices.iter().enumerate() {
            let active = selected.as_deref() == Some(dev.addr.as_str());
            dev_box = dev_box.child(button(
                format!("{} {} ({})", if active { "●" } else { "○" }, dev.name, dev.addr),
                format!("select-device:{idx}"),
                if active { "#2563EB" } else { "#1E293B" },
                busy,
            ));
        }
    }

    let push_row = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Row)
        .gap(8)
        .width_full()
        .child(button("输入文字推送", "push-dialog", "#2563EB", busy || devices.is_empty()).width_full())
        .child(button("剪贴板推送", "push-clipboard", "#0284C7", busy || devices.is_empty()).width_full());

    let file_row = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Row)
        .gap(8)
        .width_full()
        .child(button("导入 TXT/MD", "push-file", "#0D9488", busy || devices.is_empty()).width_full())
        .child(button("拉取手环便签", "pull-notes", "#334155", busy || devices.is_empty()).width_full());

    let export_row = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Row)
        .gap(8)
        .width_full()
        .child(button("复制备份内容", "copy-backup", "#475569", busy || backup_count == 0).width_full())
        .child(button("导出 Markdown", "export-backup", "#B45309", busy || backup_count == 0).width_full());

    let util_row = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Row)
        .gap(8)
        .width_full()
        .child(button("重连通道", "refresh", "#1E293B", busy).width_full())
        .child(button("启动腕上便签", "launch", "#1D4ED8", busy || devices.is_empty()).width_full());

    let mut root = Element::new(ElementType::Div, None)
        .flex()
        .flex_direction(FlexDirection::Column)
        .width_full()
        .min_height(360)
        .padding(12)
        .gap(8)
        .bg("#0B1120")
        .text_color("#F8FAFC")
        .child(header)
        .child(status_card)
        .child(dev_box)
        .child(push_row)
        .child(file_row)
        .child(export_row)
        .child(util_row);

    if let Some(err) = error {
        root = root.child(
            Element::new(ElementType::Div, Some(&err))
                .padding(10)
                .radius(6)
                .bg("#3B1522")
                .text_color("#FDA4AF")
                .width_full(),
        );
    }

    ui_v3::render(element_id, root);
}

fn hex_nibble(b: u8) -> Option<u8> {
    match b {
        b'0'..=b'9' => Some(b - b'0'),
        b'a'..=b'f' => Some(b - b'a' + 10),
        b'A'..=b'F' => Some(b - b'A' + 10),
        _ => None,
    }
}

fn decode_hex_utf8(hex: &str) -> Result<String, String> {
    let t = hex.trim();
    if t.len() % 2 != 0 {
        return Err("payloadHex 长度无效".into());
    }
    let bytes = t
        .as_bytes()
        .chunks_exact(2)
        .map(|p| Ok((hex_nibble(p[0]).ok_or("hex")? << 4) | hex_nibble(p[1]).ok_or("hex")?))
        .collect::<Result<Vec<u8>, &str>>()
        .map_err(|_| "payloadHex 解析失败".to_string())?;
    String::from_utf8(bytes).map_err(|_| "payloadHex 非 UTF-8".into())
}

pub fn decode_interconnect_envelope(
    payload: &str,
) -> Result<(Value, Option<String>, Option<String>), String> {
    let outer: Value = serde_json::from_str(payload).map_err(|_| "封包 JSON 无效".to_string())?;
    let addr = outer.get("addr").and_then(Value::as_str).map(str::to_string);
    let pkg = ["pkgName", "packageName", "package"]
        .iter()
        .find_map(|k| outer.get(k).and_then(Value::as_str))
        .map(str::to_string);

    let mut cur = outer;
    for _ in 0..4 {
        if cur.get("v").is_some() && cur.get("type").is_some() {
            return Ok((cur, addr, pkg));
        }
        if let Some(s) = cur.as_str() {
            cur = serde_json::from_str(s).map_err(|_| "内层 JSON 无效".to_string())?;
            continue;
        }
        if let Some(nested) = ["payloadText", "payload", "data"]
            .iter()
            .find_map(|k| cur.get(k).filter(|v| !v.is_null()))
        {
            cur = nested.clone();
            continue;
        }
        if let Some(hex) = cur.get("payloadHex").and_then(Value::as_str) {
            cur = Value::String(decode_hex_utf8(hex)?);
            continue;
        }
        break;
    }
    Err("缺少协议字段".into())
}

pub fn parse_raw_text_to_note(raw: &str, fallback_title: &str) -> (String, String, String) {
    let normalized = raw.replace("\r\n", "\n").replace('\r', "\n");
    let trimmed = normalized.trim();
    let clipped: String = trimmed.chars().take(MAX_PUSH_BODY_CHARS).collect();
    let lines: Vec<&str> = clipped.lines().collect();
    let first_line = lines.first().copied().unwrap_or("").trim();
    let title = if first_line.starts_with('#') {
        first_line.trim_start_matches('#').trim().chars().take(36).collect()
    } else if !first_line.is_empty() && lines.len() > 1 && first_line.chars().count() <= 28 {
        first_line.to_string()
    } else {
        fallback_title.chars().take(36).collect()
    };
    let category = if clipped.contains("- [ ]") || clipped.contains("- [x]") {
        "todo"
    } else {
        "note"
    };
    (title, clipped, category.to_string())
}

pub fn notes_snapshot_to_markdown(val: &Value) -> (usize, String) {
    let arr = val
        .get("notes")
        .and_then(Value::as_array)
        .cloned()
        .unwrap_or_default();
    let mut out = String::from("# 腕上便签备份导出\n\n");
    for item in &arr {
        let title = item.get("title").and_then(Value::as_str).unwrap_or("未命名便签");
        let cat = item.get("category").and_then(Value::as_str).unwrap_or("note");
        let pinned = item.get("pinned").and_then(Value::as_bool).unwrap_or(false);
        let body = item.get("body").and_then(Value::as_str).unwrap_or("");
        if pinned {
            out.push_str(&format!("## [置顶 · {cat}] {title}\n\n{body}\n\n---\n\n"));
        } else {
            out.push_str(&format!("## [{cat}] {title}\n\n{body}\n\n---\n\n"));
        }
    }
    (arr.len(), out)
}

async fn ensure_registered(addr: &str) {
    let known = with_state(|s| s.registered_addrs.contains(addr));
    if !known && register::register_interconnect_recv(addr, PACKAGE_NAME).await.is_ok() {
        with_state(|s| {
            s.registered_addrs.insert(addr.to_string());
        });
    }
}

async fn send_qaic_with_retry(addr: &str, msg: &str) -> Result<(), String> {
    for attempt in 0..2 {
        if interconnect::send_qaic_message(addr, PACKAGE_NAME, msg).await.is_ok() {
            return Ok(());
        }
        if attempt == 0 {
            let _ = register::register_interconnect_recv(addr, PACKAGE_NAME).await;
        }
    }
    Err("发送至手环失败，请先在手环打开《腕上便签》".into())
}

fn next_req_id() -> String {
    with_state(|s| {
        s.seq += 1;
        format!("bn_host_{}", s.seq)
    })
}

fn active_addr() -> Result<String, String> {
    with_state(|s| {
        s.selected_device
            .clone()
            .or_else(|| s.devices.first().map(|d| d.addr.clone()))
    })
    .ok_or_else(|| "当前没有已连接的穿戴设备".to_string())
}

async fn push_text_to_watch(raw: &str, fallback_title: &str) -> Result<(), String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("推送内容为空".into());
    }
    let addr = active_addr()?;
    ensure_registered(&addr).await;
    let (title, body, category) = parse_raw_text_to_note(trimmed, fallback_title);
    let req = json!({
        "v": PROTOCOL_VERSION,
        "type": "request",
        "id": next_req_id(),
        "action": "push_note",
        "payload": {
            "syncId": format!("host_{}", with_state(|s| s.push_count + 1)),
            "title": title,
            "body": body,
            "category": category,
            "pinned": false
        }
    })
    .to_string();
    send_qaic_with_retry(&addr, &req).await?;
    with_state(|s| {
        s.push_count += 1;
        s.status = format!("已发送便签：{title}");
        s.last_summary = format!("推送长度 {} 字，若手环未打开请先点「启动腕上便签」", trimmed.chars().count());
        s.error = None;
    });
    render_current();
    Ok(())
}

async fn refresh_and_register(schedule_retry: bool) -> Result<(), String> {
    let devices = device::get_connected_device_list().await;
    let addrs: Vec<String> = devices.iter().map(|d| d.addr.clone()).collect();
    let mut reg_ok = HashSet::new();
    for addr in &addrs {
        if register::register_interconnect_recv(addr, PACKAGE_NAME)
            .await
            .is_ok()
        {
            reg_ok.insert(addr.clone());
        }
    }
    let reg_count = reg_ok.len();
    with_state(|s| {
        s.devices = devices;
        if s.selected_device.as_deref().is_none_or(|sel| !addrs.iter().any(|a| a == sel)) {
            s.selected_device = addrs.first().cloned();
        }
        for addr in reg_ok {
            s.registered_addrs.insert(addr);
        }
        s.error = None;
        s.status = if s.devices.is_empty() {
            "等待穿戴设备连接...".into()
        } else if reg_count > 0 {
            format!("已就绪（{reg_count} 台设备）")
        } else {
            "设备已连接，通道注册失败".into()
        };
    });
    render_current();
    if schedule_retry && addrs.is_empty() {
        let _ = timer::set_timeout(3_000, DISCOVERY_RETRY_PAYLOAD).await;
    }
    Ok(())
}

async fn process_interconnect_message(raw_payload: &str) -> Result<(), String> {
    let (msg, env_addr, env_pkg) = decode_interconnect_envelope(raw_payload)?;
    if let Some(pkg) = env_pkg.as_deref()
        && pkg != PACKAGE_NAME
    {
        return Ok(());
    }
    if msg.get("v").and_then(Value::as_u64) != Some(PROTOCOL_VERSION) {
        return Ok(());
    }

    let msg_type = msg.get("type").and_then(Value::as_str).unwrap_or("");
    let addr = match env_addr {
        Some(a) => a,
        None => active_addr()?,
    };
    ensure_registered(&addr).await;

    if msg_type == "request" {
        let id = msg.get("id").and_then(Value::as_str).unwrap_or("").to_string();
        let action = msg.get("action").and_then(Value::as_str).unwrap_or("");
        if action == "backup_notes" {
            let payload = msg.get("payload").cloned().unwrap_or_else(|| json!({}));
            let (cnt, md) = notes_snapshot_to_markdown(&payload);
            with_state(|s| {
                s.backed_up_count = cnt;
                s.backed_up_markdown = md;
                s.status = format!("已接收手环备份 {cnt} 条便签");
                s.last_summary = "可点击下方「复制备份内容」或「导出 Markdown」保存".into();
                s.error = None;
            });
            render_current();
            if !id.is_empty() {
                let resp = json!({
                    "v": PROTOCOL_VERSION,
                    "type": "response",
                    "id": id,
                    "ok": true,
                    "result": { "count": cnt }
                })
                .to_string();
                let _ = send_qaic_with_retry(&addr, &resp).await;
            }
        }
        return Ok(());
    }

    if msg_type == "response" && msg.get("ok").and_then(Value::as_bool) == Some(true) {
        if let Some(res) = msg.get("result") {
            if res.get("notes").is_some() {
                let (cnt, md) = notes_snapshot_to_markdown(res);
                with_state(|s| {
                    s.backed_up_count = cnt;
                    s.backed_up_markdown = md;
                    s.status = format!("已拉取手环 {cnt} 条便签");
                    s.last_summary = "可导出为 Markdown 或复制到剪贴板".into();
                    s.error = None;
                });
                render_current();
            } else if res.get("syncedCount").is_some() {
                let cnt = res.get("syncedCount").and_then(Value::as_u64).unwrap_or(1);
                with_state(|s| {
                    s.status = format!("手环已保存 {cnt} 条推送便签");
                    s.error = None;
                });
                render_current();
            }
        }
    }

    Ok(())
}

async fn handle_push_dialog() -> Result<(), String> {
    let info = DialogInfo {
        title: "推送便签到手环".to_string(),
        content: "第一行将自动作为标题（最多截取 5200 字；支持「- [ ] 」待办语法）：".to_string(),
        buttons: vec![
            DialogButton {
                id: "cancel".to_string(),
                primary: false,
                content: "取消".to_string(),
            },
            DialogButton {
                id: "send".to_string(),
                primary: true,
                content: "推入手环".to_string(),
            },
        ],
    };
    let res = dialog::show_dialog(DialogType::Input, DialogStyle::Website, &info).await;
    if res.clicked_btn_id != "send" {
        return Ok(());
    }
    push_text_to_watch(&res.input_result, "电脑/手机推送便签").await
}

async fn handle_push_clipboard() -> Result<(), String> {
    let text = clipboard::read_text()
        .await
        .map_err(|_| "读取剪贴板失败或为空".to_string())?;
    push_text_to_watch(&text, "剪贴板便签").await
}

async fn handle_push_file() -> Result<(), String> {
    let cfg = PickConfig {
        read: true,
        copy_to: None,
    };
    let filter = FilterConfig {
        multiple: false,
        extensions: vec!["txt".to_string(), "md".to_string()],
        default_directory: String::new(),
        default_file_name: String::new(),
    };
    let picked = dialog::pick_file(&cfg, &filter).await;
    if picked.name.trim().is_empty() || picked.data.is_empty() {
        return Ok(());
    }
    let text = String::from_utf8_lossy(&picked.data).into_owned();
    let title = picked
        .name
        .trim_end_matches(".md")
        .trim_end_matches(".txt");
    push_text_to_watch(&text, title).await
}

async fn handle_pull_notes() -> Result<(), String> {
    let addr = active_addr()?;
    ensure_registered(&addr).await;
    let req = json!({
        "v": PROTOCOL_VERSION,
        "type": "request",
        "id": next_req_id(),
        "action": "pull_notes",
        "payload": {}
    })
    .to_string();
    send_qaic_with_retry(&addr, &req).await?;
    with_state(|s| {
        s.status = "已向手环请求便签列表...".into();
        s.error = None;
    });
    render_current();
    Ok(())
}

async fn handle_copy_backup() -> Result<(), String> {
    let md = with_state(|s| s.backed_up_markdown.clone());
    if md.trim().is_empty() {
        return Err("尚无备份内容，请先从手环拉取或备份".into());
    }
    clipboard::write_text(&md)
        .await
        .map_err(|_| "写入剪贴板失败".to_string())?;
    with_state(|s| {
        s.status = "已将全部备份内容复制到剪贴板".into();
        s.error = None;
    });
    render_current();
    Ok(())
}

async fn handle_export_backup() -> Result<(), String> {
    let md = with_state(|s| s.backed_up_markdown.clone());
    if md.trim().is_empty() {
        return Err("尚无备份内容，请先从手环拉取或备份".into());
    }
    let filter = FilterConfig {
        multiple: false,
        extensions: vec!["md".to_string(), "txt".to_string()],
        default_directory: String::new(),
        default_file_name: "band_notes_backup.md".to_string(),
    };
    let sess = dialog::save_file_start(&filter)
        .await
        .map_err(|_| "已取消或无法创建导出文件".to_string())?;
    if dialog::save_file_write_chunk(sess.session_id, md.as_bytes())
        .await
        .is_err()
    {
        dialog::save_file_abort(sess.session_id).await;
        return Err("写入导出文件失败".into());
    }
    dialog::save_file_finish(sess.session_id)
        .await
        .map_err(|_| "完成导出文件保存失败".to_string())?;
    with_state(|s| {
        s.status = format!("已导出备份：{}", sess.name);
        s.error = None;
    });
    render_current();
    Ok(())
}

async fn launch_watch_app() -> Result<(), String> {
    let addr = active_addr()?;
    ensure_registered(&addr).await;
    let apps = thirdpartyapp::get_thirdparty_app_list(&addr)
        .await
        .map_err(|_| "获取手环应用列表失败".to_string())?;
    let target = apps
        .iter()
        .find(|a| a.package_name == PACKAGE_NAME)
        .ok_or_else(|| "手环尚未安装《腕上便签》(.rpk)".to_string())?;
    thirdpartyapp::launch_qa(&addr, target, "/")
        .await
        .map_err(|_| "无法启动《腕上便签》".to_string())?;
    with_state(|s| {
        s.status = "已在穿戴设备启动《腕上便签》".into();
        s.error = None;
    });
    render_current();
    Ok(())
}

impl LifecycleGuest for Plugin {
    fn on_load() {
        let _ = state();
        astrobox_ng_wit::spawn(async {
            let _ = refresh_and_register(true).await;
        });
    }
}

impl EventGuest for Plugin {
    fn on_event(
        event_type: EventType,
        event_payload: String,
    ) -> astrobox_ng_wit::FutureReader<String> {
        let (writer, reader) = astrobox_ng_wit::wit_future::new::<String>(String::new);
        let res = astrobox_ng_wit::block_on(async move {
            match event_type {
                EventType::InterconnectMessage => process_interconnect_message(&event_payload).await,
                EventType::DeviceAction => refresh_and_register(true).await,
                EventType::Timer => refresh_and_register(false).await,
                _ => Ok(()),
            }
        });
        if let Err(err) = res {
            with_state(|s| s.error = Some(err));
            render_current();
        }
        astrobox_ng_wit::spawn(async move {
            let _ = writer.write(String::new()).await;
        });
        reader
    }

    fn on_ui_event_v3(
        event_id: String,
        _event: Event,
        _event_payload: String,
    ) -> astrobox_ng_wit::FutureReader<String> {
        let (writer, reader) = astrobox_ng_wit::wit_future::new::<String>(String::new);
        let res = astrobox_ng_wit::block_on(async move {
            if let Some(idx_str) = event_id.strip_prefix("select-device:") {
                if let Ok(idx) = idx_str.parse::<usize>() {
                    with_state(|s| {
                        if let Some(dev) = s.devices.get(idx) {
                            s.selected_device = Some(dev.addr.clone());
                        }
                    });
                }
                refresh_and_register(false).await
            } else if event_id == "refresh" {
                refresh_and_register(false).await
            } else if event_id == "launch" {
                launch_watch_app().await
            } else if event_id == "push-dialog" {
                handle_push_dialog().await
            } else if event_id == "push-clipboard" {
                handle_push_clipboard().await
            } else if event_id == "push-file" {
                handle_push_file().await
            } else if event_id == "pull-notes" {
                handle_pull_notes().await
            } else if event_id == "copy-backup" {
                handle_copy_backup().await
            } else if event_id == "export-backup" {
                handle_export_backup().await
            } else {
                Ok(())
            }
        });
        if let Err(err) = res {
            with_state(|s| s.error = Some(err));
            render_current();
        }
        astrobox_ng_wit::spawn(async move {
            let _ = writer.write(String::new()).await;
        });
        reader
    }

    fn on_ui_render(element_id: String) -> astrobox_ng_wit::FutureReader<()> {
        let (writer, reader) = astrobox_ng_wit::wit_future::new::<()>(|| ());
        with_state(|s| s.element_id = Some(element_id));
        render_current();
        let res = astrobox_ng_wit::block_on(refresh_and_register(false));
        if let Err(err) = res {
            with_state(|s| s.error = Some(err));
            render_current();
        }
        astrobox_ng_wit::spawn(async move {
            let _ = writer.write(()).await;
        });
        reader
    }

    fn on_card_render(_card_id: String) -> astrobox_ng_wit::FutureReader<()> {
        let (writer, reader) = astrobox_ng_wit::wit_future::new::<()>(|| ());
        astrobox_ng_wit::spawn(async move {
            let _ = writer.write(()).await;
        });
        reader
    }
}

astrobox_ng_wit::export!(Plugin);

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_title_and_todo_category_from_text() {
        let (title, body, cat) = parse_raw_text_to_note("# 周末购物\n- [ ] 牛奶\n- [ ] 面包", "默认");
        assert_eq!(title, "周末购物");
        assert_eq!(cat, "todo");
        assert!(body.contains("牛奶"));
    }

    #[test]
    fn formats_backup_snapshot_markdown() {
        let snap = json!({
            "notes": [
                { "title": "取件", "category": "code", "pinned": true, "body": "12-3-408" }
            ]
        });
        let (cnt, md) = notes_snapshot_to_markdown(&snap);
        assert_eq!(cnt, 1);
        assert!(md.contains("[置顶 · code] 取件"));
    }

    #[test]
    fn decodes_hex_interconnect_envelope() {
        let inner = json!({
            "v": 2,
            "type": "request",
            "id": "bn-1",
            "action": "backup_notes",
            "payload": { "notes": [] }
        })
        .to_string();
        let hex: String = inner.as_bytes().iter().map(|b| format!("{b:02x}")).collect();
        let env = json!({
            "addr": "AA:BB:CC:DD",
            "pkgName": PACKAGE_NAME,
            "payloadHex": hex
        })
        .to_string();
        let (msg, addr, pkg) = decode_interconnect_envelope(&env).unwrap();
        assert_eq!(addr.as_deref(), Some("AA:BB:CC:DD"));
        assert_eq!(pkg.as_deref(), Some(PACKAGE_NAME));
        assert_eq!(msg["action"], "backup_notes");
    }
}
