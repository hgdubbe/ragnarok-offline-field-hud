import { setPalette } from "./palette.js";

const stockNames = /^(?:BasicInfo(?:V\d+)?|ShortCuts?(?:V\d+)?|Inventory(?:V\d+)?|SkillList(?:V\d+)?|MiniMap(?:V\d+)?)$/;
const themedNames = /^(?:ChatBox|WhisperBox|WinStats|Equipment|CompanionPanel|Reputation|Quest|WorldMap|Navigation|Bank|PartyFriends|Guild|Rodex|ReadRodex|WriteRodex|Achievement|CheckAttendance|Escape|ChatRoomCreate|ChatBoxSettings|GraphicsOption|SoundOption|ShortCutOption)(?:V\d+|Companion)?$/;
const pluginPanel = '[data-plugin="companion-party-overhaul"][data-window="companions"]';
const providers = {
  inventory: /^Inventory(?:V\d+)?$/,
  skills: /^SkillList(?:V\d+)?$/,
  shortcut: /^ShortCuts?(?:V\d+)?$/,
  menu: /^BasicInfo(?:V\d+)?$/,
};

const inventoryLabels = {
  item: "Items", equip: "Gear", etc: "Materials", fav: "Favorites",
};

const menuGroups = [
  ["Character", [
    ["info", "Status"], ["equip", "Equipment"], ["companion", "Companions"], ["repute", "Reputation"],
  ]],
  ["World", [
    ["quest", "Quests"], ["map", "World Map"], ["navigation", "Navigation"], ["bank", "Bank"],
  ]],
  ["Social", [
    ["party", "Party & Friends"], ["guild", "Guild"], ["chat", "Chat Room"], ["mail", "Mail"],
  ]],
  ["Progress", [
    ["achievment", "Achievements"], ["attendance", "Attendance"],
  ]],
];

const minimapStyle = `
:host {
  top: calc(clamp(15px, 3vh, 32px) + env(safe-area-inset-top)) !important;
  right: calc(clamp(12px, 2.5vw, 36px) + env(safe-area-inset-right)) !important;
  left: auto !important;
  bottom: auto !important;
}
.MiniMapUI canvas {
  display: block;
  border-radius: 3px;
  outline: 1px solid var(--field-line);
}
.MiniMapUI .info_container {
  padding-block: 4px;
  background: var(--field-chrome, var(--field-inset));
  color: var(--field-ink);
  font: 11px/1.2 system-ui, sans-serif;
  font-variant-numeric: tabular-nums;
}
.MiniMapUI .info_container .coordinates {
  color: var(--field-ink) !important;
  text-shadow: none !important;
}
.MiniMapUI .info_container > ui-button { filter: var(--field-map-icon-filter); }
`;

const number = new Intl.NumberFormat();
const metric = (label, cls = "") => `
  <div class="metric ${cls}">
    <span>${label}</span><meter min="0" max="1" value="0" aria-label="${label}"></meter><output></output>
    <span class="track" aria-hidden="true"></span>
  </div>`;

const markup = `
  <div class="hud" hidden>
    <section class="frame target" aria-label="Target" hidden>
      <div class="identity"><strong></strong></div>
      ${metric("HP")}<p class="target-note" hidden>HP unavailable</p>
    </section>
    <p class="message" role="status"></p>
    <div class="bottom">
      <section class="frame player" aria-label="Player">
        <div class="identity"><strong></strong></div>
        <div class="vitals">${metric("HP")}${metric("SP", "mana")}</div>
      </section>
      <div class="action-bar" role="group" aria-label="Action bar">
        ${Array.from({ length: 9 }, (_, index) => `<button class="slot" type="button" data-slot="${index}" disabled>
          <span class="slot-art" aria-hidden="true"></span><span class="cooldown" aria-hidden="true"></span>
          <span class="slot-pulse" aria-hidden="true"></span>
          <b aria-hidden="true"></b><small aria-hidden="true"></small>
        </button>`).join("")}
      </div>
    </div>
    <nav class="dock-buttons" aria-label="Game panels">
      <button type="button" data-open="inventory" aria-controls="field-panel" aria-expanded="false">Inventory</button>
      <button type="button" data-open="skills" aria-controls="field-panel" aria-expanded="false">Skills</button>
      <button type="button" class="game-toggle" aria-label="Game" aria-controls="field-game-menu" aria-expanded="false">Game</button>
    </nav>
    <section class="game-menu" id="field-game-menu" aria-labelledby="field-game-title" hidden>
      <header><h2 id="field-game-title">Game menu</h2><button class="close" type="button" aria-label="Close game menu">&#215;</button></header>
      <div class="game-groups"></div>
      <fieldset class="appearance">
        <legend>Appearance</legend>
        <label><input type="radio" name="appearance" value="dark">Dark</label>
        <label><input type="radio" name="appearance" value="light">Light</label>
        <label><input type="radio" name="appearance" value="ragnarok">Ragnarok</label>
      </fieldset>
      <footer>
        <button type="button" data-native="options">Options</button>
        <button type="button" data-classic>Classic UI</button>
      </footer>
    </section>
    <aside class="panel" id="field-panel" aria-labelledby="field-title" hidden>
      <header><h2 id="field-title"></h2><button class="close" type="button" aria-label="Close panel">&#215;</button></header>
      <nav class="categories" aria-label="Inventory categories"></nav>
      <div class="contents"><p class="empty"></p><div class="entries"></div></div>
      <footer>
        <p class="selection">Select an entry.</p>
        <div class="commands">
          <button type="button" data-command="use" disabled>Use</button>
          <button type="button" data-command="info" disabled>Details</button>
          <select aria-label="Action bar slot">${Array.from({ length: 9 }, (_, index) => `<option value="${index}">${index + 1}</option>`).join("")}</select>
          <button type="button" data-command="bind" disabled>Assign</button>
        </div>
      </footer>
    </aside>
  </div>
  <button class="classic" type="button" hidden>Show Field HUD</button>`;

function paintMetric(node, value, max) {
  const known = Number.isFinite(value) && Number.isFinite(max) && max > 0;
  const gauge = node.querySelector("meter");
  const level = known ? Math.min(1, Math.max(0, value / max)) : 0;
  if (gauge.value !== level) {
    gauge.value = level;
    node.style.setProperty("--level", String(level));
  }
  const output = node.querySelector("output");
  const text = known ? `${number.format(value)} / ${number.format(max)}` : "—";
  if (output.textContent !== text) output.textContent = text;
  return known;
}

function skillEntries(root) {
  const result = new Map();
  for (const node of root.querySelectorAll(".skill[data-index]")) {
    const id = Number(node.dataset.index);
    const level = Number(node.querySelector(".current")?.textContent);
    const name = node.querySelector(".name")?.firstChild?.textContent.trim();
    if (!Number.isInteger(id) || id <= 0 || !(level > 0) || !name) continue;
    const old = result.get(id);
    if (old && node.tagName !== "TR") continue;
    const passive = node.classList.contains("passive") || !node.classList.contains("active") &&
      /^passive$/i.test(node.querySelector(".consume")?.textContent.trim() || "");
    result.set(id, { id, node, name, level, passive, image: node.querySelector(".icon img")?.src || "" });
  }
  return [...result.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function inventoryEntries(root) {
  return [...root.querySelectorAll(".container .content .item[data-index]")]
    .map((node, i) => ({
      id: Number(node.dataset.index), node, name: `Item ${i + 1}`,
      count: node.querySelector(".count")?.textContent.trim() || "1",
      background: node.querySelector(".icon")?.style.backgroundImage || "",
    }))
    .filter(entry => Number.isInteger(entry.id) && entry.id >= 0);
}

function nativeItemName(entry) {
  const tooltip = entry.node.getRootNode().querySelector(".overlay");
  if (!tooltip) return entry.name;
  entry.node.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
  const name = tooltip.style.display === "block" ? tooltip.textContent.trim() : "";
  entry.node.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }));
  return name.replace(/:\s*\d+\s*(?:ea|Quantity)\s*$/i, "") || entry.name;
}

export default async function init(_settings, api) {
  const host = document.createElement("div");
  host.id = "ro-field-hud";
  const root = host.attachShadow({ mode: "open" });
  const stylesheet = document.createElement("style");
  const [hudStyle, nativeStyle] = await Promise.all(["style.css", "native.css"].map(async name => {
    const response = await fetch(new URL(name, import.meta.url));
    if (!response.ok) throw new Error(`Field HUD stylesheet is unavailable: ${name}`);
    return response.text();
  }));
  stylesheet.textContent = hudStyle;
  const palette = new CSSStyleSheet();
  root.adoptedStyleSheets = [palette];
  root.innerHTML = markup;
  root.prepend(stylesheet);
  document.body.append(host);

  const q = selector => root.querySelector(selector);
  const hud = q(".hud"), classic = q(".classic"), drawer = q(".panel"), list = q(".entries");
  const gameMenu = q(".game-menu"), gameToggle = q(".game-toggle"), gameGroups = q(".game-groups");
  const dockClose = drawer.querySelector(".close"), gameClose = gameMenu.querySelector(".close");
  const status = q(".message"), categories = q(".categories"), empty = q(".empty");
  const player = q(".player"), target = q(".target"), slotPicker = q(".commands select");
  const launchers = [...root.querySelectorAll("[data-open]")];
  const slots = [...root.querySelectorAll(".slot")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function pulseSlot(button, ready = false) {
    if (reduceMotion.matches) return;
    const pulse = button.querySelector(".slot-pulse");
    for (const running of pulse.getAnimations()) running.cancel();
    pulse.animate(
      [{ opacity: ready ? .6 : .95, scale: .9 }, { opacity: 0, scale: 1.25 }],
      { duration: ready ? 250 : 190, easing: "cubic-bezier(.18,.75,.26,1)" },
    );
  }
  const components = new Map();
  const presentations = new Map();
  const abort = new AbortController();
  const on = (node, event, callback) => node.addEventListener(event, callback, { signal: abort.signal });

  let playing = false, panel = null, selected = null;
  let enabled = api.preferences.get("enabled", true) !== false;

  function savePreference(key, value) {
    try { return api.preferences.set(key, value) !== false; }
    catch { return false; }
  }

  function chooseAppearance(value, persist = false) {
    const appearance = setPalette(palette, value);
    q(`.appearance input[value="${appearance}"]`).checked = true;
    if (persist && !savePreference("appearance", appearance)) {
      feedback("Could not save appearance.");
    }
  }
  chooseAppearance(api.preferences.get("appearance", "dark"));
  let listKey = "", categoryKey = "", currentRows = [], timeout = 0;

  const pluginWindows = new MutationObserver(records => {
    for (const record of records) {
      for (const element of record.addedNodes) registerPluginPanel(element);
      for (const element of record.removedNodes) {
        if (element.matches?.(pluginPanel) && !element.isConnected) unregister(element);
      }
    }
  });
  pluginWindows.observe(document.body, { childList: true });
  for (const element of document.querySelectorAll(pluginPanel)) registerPluginPanel(element);
  api.cleanup(() => {
    pluginWindows.disconnect();
    abort.abort();
    clearTimeout(timeout);
    for (const style of presentations.values()) removePresentation(style);
    host.remove();
  });

  function feedback(text) {
    status.textContent = text;
    clearTimeout(timeout);
    timeout = setTimeout(() => { status.textContent = ""; }, 3000);
  }

  function applyPresentation(component) {
    if (!playing || !enabled || presentations.has(component.host)) return;
    const style = document.createElement("style");
    // The client keeps owning state, input bindings and packet handling.
    if (/^MiniMap/.test(component.name)) style.textContent = minimapStyle;
    else if (themedNames.test(component.name)) style.textContent = nativeStyle;
    else style.textContent = ":host { visibility: hidden !important; pointer-events: none !important; } :host * { visibility: hidden !important; pointer-events: none !important; }";
    style.dataset.fieldHudPresentation = component.name;
    component.root.append(style);
    component.root.adoptedStyleSheets = [...component.root.adoptedStyleSheets, palette];
    presentations.set(component.host, style);
  }

  function setMode() {
    hud.hidden = !playing || !enabled;
    classic.hidden = !playing || enabled;
    if (playing && enabled) {
      for (const component of components.values()) applyPresentation(component);
    } else {
      for (const style of presentations.values()) removePresentation(style);
      presentations.clear();
    }
  }

  function register(component) {
    if (!stockNames.test(component.name) && !themedNames.test(component.name)) return;
    components.set(component.host, component);
    applyPresentation(component);
  }
  function registerPluginPanel(element) {
    if (!element.matches?.(pluginPanel) || !element.shadowRoot) return;
    register({ name: "CompanionPanel", host: element, root: element.shadowRoot });
  }

  function removePresentation(style) {
    if (!style) return;
    const shadow = style.getRootNode();
    if (shadow instanceof ShadowRoot) {
      shadow.adoptedStyleSheets = shadow.adoptedStyleSheets.filter(sheet => sheet !== palette);
    }
    style.remove();
  }

  function unregister(element) {
    removePresentation(presentations.get(element));
    presentations.delete(element);
    components.delete(element);
  }

  api.on("ui:append", register);
  api.on("ui:remove", ({ host: element }) => unregister(element));
  for (const component of api.components.current()) register(component);

  function provider(kind) {
    return [...components.values()].find(({ name }) => providers[kind].test(name))?.root;
  }

  function nativeMenuButton(id, source = provider("menu")) {
    const button = [...(source?.querySelectorAll(".buttons > div[id], .buttons button") || [])]
      .find(node => node.id === id || (!node.id && node.classList[0] === id));
    return button && !button.hidden && getComputedStyle(button).display !== "none" ? button : null;
  }

  function chooseMenu(open, returnFocus = false) {
    gameMenu.hidden = !open;
    host.classList.toggle("game-open", open);
    gameToggle.setAttribute("aria-expanded", String(open));
    if (!open) {
      if (returnFocus) gameToggle.focus();
      return;
    }
    choosePanel(null);
    const source = provider("menu");
    const groups = [];
    for (const [title, items] of menuGroups) {
      const available = items.filter(([id]) => nativeMenuButton(id, source));
      if (!available.length) continue;
      const group = document.createElement("section");
      const heading = document.createElement("h3");
      heading.textContent = title;
      group.append(heading);
      for (const [id, label] of available) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.native = id;
        button.textContent = label;
        group.append(button);
      }
      groups.push(group);
    }
    if (!groups.length) {
      const message = document.createElement("p");
      message.className = "empty";
      message.textContent = "Game shortcuts are unavailable.";
      groups.push(message);
    }
    gameGroups.replaceChildren(...groups);
    gameClose.focus();
  }

  function choosePanel(next, returnFocus = false) {
    const previous = panel;
    panel = next;
    selected = null;
    listKey = "";
    categoryKey = "";
    list.replaceChildren();
    drawer.hidden = !panel;
    for (const button of launchers) button.setAttribute("aria-expanded", String(button.dataset.open === panel));
    if (panel) {
      chooseMenu(false);
      q("#field-title").textContent = panel === "inventory" ? "Inventory" : "Skills";
      q(".contents").scrollTop = 0;
      drawPanel();
      dockClose.focus();
    } else if (returnFocus) {
      launchers.find(button => button.dataset.open === previous)?.focus();
    }
  }

  function changeEnabled(next) {
    enabled = next;
    choosePanel(null);
    chooseMenu(false);
    const saved = savePreference("enabled", next);
    setMode();
    if (next) {
      launchers[0].focus();
      if (!saved) feedback("Could not save the HUD preference.");
    } else {
      classic.focus();
    }
  }

  function drawSelection() {
    const entry = currentRows.find(row => row.id === selected);
    const name = entry && panel === "inventory" ? nativeItemName(entry) : entry?.name;
    q(".selection").textContent = name || "Select an entry.";
    q('[data-command="use"]').disabled = !entry || entry.passive === true;
    q('[data-command="use"]').textContent = panel === "inventory" ? "Use / equip" : "Use skill";
    q('[data-command="info"]').disabled = !entry;
    q('[data-command="bind"]').disabled = !entry || entry.passive === true;
    slotPicker.disabled = !entry || entry.passive === true;
    for (const button of list.children) {
      button.setAttribute("aria-pressed", String(Number(button.dataset.entry) === selected));
      if (name && Number(button.dataset.entry) === selected) button.setAttribute("aria-label", name);
    }
  }

  function drawPanel() {
    const source = provider(panel);
    const isSkills = panel === "skills";
    const tabs = isSkills ? [] : [...(source?.querySelectorAll(".tabs button[data-tab]") || [])];
    const tabKey = tabs.map(node => `${node.dataset.tab}:${node.classList.contains("selected")}`).join("|");
    if (tabKey !== categoryKey) {
      categoryKey = tabKey;
      const focused = root.activeElement?.dataset.tab;
      categories.replaceChildren(...tabs.map(node => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.tab = node.dataset.tab;
        button.textContent = inventoryLabels[node.dataset.tab] || node.textContent.trim() || "Other";
        button.setAttribute("aria-pressed", String(node.classList.contains("selected")));
        return button;
      }));
      [...categories.children].find(button => button.dataset.tab === focused)?.focus();
    }
    categories.hidden = !tabs.length;
    const rows = !source ? [] : isSkills ? skillEntries(source) : inventoryEntries(source);
    currentRows = rows;
    empty.textContent = !source ? "Game data is unavailable. Open Classic UI to check." :
      isSkills ? "No learned skills." : "This category is empty.";
    empty.hidden = rows.length > 0;
    list.classList.toggle("skills", isSkills);
    const key = JSON.stringify(rows.map(({ node, ...data }) => data));
    if (key === listKey) return;
    listKey = key;
    if (!rows.some(row => row.id === selected)) selected = null;
    const focused = root.activeElement?.dataset.entry;
    list.replaceChildren(...rows.map(entry => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "entry";
      button.dataset.entry = entry.id;
      button.setAttribute("aria-label", isSkills ? entry.name : `${entry.name}, quantity ${entry.count}`);
      const art = document.createElement("span");
      art.className = "art";
      if (entry.image) art.style.backgroundImage = `url(${JSON.stringify(entry.image)})`;
      else if (entry.background) art.style.backgroundImage = entry.background;
      const detail = document.createElement("span");
      detail.className = isSkills ? "level" : "amount";
      detail.textContent = isSkills ? `Lv ${entry.level}${entry.passive ? " · Passive" : ""}` : entry.count;
      button.append(art);
      if (isSkills) button.append(document.createTextNode(entry.name));
      button.append(detail);
      return button;
    }));
    drawSelection();
    if (focused !== undefined) {
      ([...list.children].find(button => button.dataset.entry === focused) || dockClose).focus();
    }
  }

  function drawBar() {
    const source = provider("shortcut");
    for (const [index, button] of slots.entries()) {
      const node = source?.querySelector(`.container[data-index="${index}"]`);
      const tooltip = node?.getAttribute("data-tooltip")?.trim() || "";
      const match = tooltip.match(/^\[\s*(.*?)\s*\]\s*(.*)$/);
      const background = node?.querySelector(".img")?.style.backgroundImage || "";
      const hotkey = match?.[1] || (!node?.querySelector(".icon") ? tooltip : "");
      const assigned = Boolean(node?.querySelector(".icon"));
      button.querySelector("b").textContent = hotkey || String(index + 1);
      button.querySelector("small").textContent = node?.querySelector(".amount")?.textContent || "";
      button.querySelector(".slot-art").style.backgroundImage = background;
      const cooldown = button.querySelector(".cooldown");
      const overlay = node?.querySelector(".cooldown-overlay");
      if (assigned && cooldown.style.background && !overlay) pulseSlot(button, true);
      cooldown.style.background = overlay?.style.background || "";
      button.classList.toggle("assigned", assigned);
      button.disabled = !assigned;
      button.title = assigned ? tooltip || `Use slot ${index + 1}` : `Empty slot ${index + 1}`;
      button.setAttribute("aria-label", button.title);
      slotPicker.options[index].textContent = hotkey || `Slot ${index + 1}`;
    }
  }

  function render() {
    if (document.hidden) return;
    const state = api.snapshot();
    const active = Boolean(state.map && state.player);
    if (active !== playing) {
      playing = active;
      if (!playing) {
        choosePanel(null);
        chooseMenu(false);
      }
      setMode();
    }
    if (!playing || !enabled) return;
    player.querySelector("strong").textContent = state.player.name || "Player";
    const [hp, sp] = player.querySelectorAll(".metric");
    paintMetric(hp, state.player.hp, state.player.maxHp);
    paintMetric(sp, state.player.sp, state.player.maxSp);
    target.hidden = !state.target;
    if (state.target) {
      target.querySelector("strong").textContent = state.target.name || "Selected target";
      const row = target.querySelector(".metric");
      row.hidden = !paintMetric(row, state.target.hp, state.target.maxHp);
      target.querySelector(".target-note").hidden = !row.hidden;
    }
    drawBar();
    if (panel) drawPanel();
  }

  on(root, "click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button === classic || button.hasAttribute("data-classic")) {
      changeEnabled(button === classic);
    } else if (button.dataset.open) {
      choosePanel(panel === button.dataset.open ? null : button.dataset.open, true);
    } else if (button === dockClose) {
      choosePanel(null, true);
    } else if (button === gameToggle) {
      chooseMenu(gameMenu.hidden, true);
    } else if (button === gameClose) {
      chooseMenu(false, true);
    } else if (button.dataset.native) {
      const id = button.dataset.native;
      chooseMenu(false, true);
      if (id === "options") {
        if (!api.actions.perform("menu")) feedback("Options unavailable.");
      } else {
        const source = provider("menu");
        const native = nativeMenuButton(id, source);
        if (!native) feedback("This shortcut is no longer available.");
        else {
          // Other mods can intercept the native press above its shadow root.
          for (const type of ["mousedown", "mouseup", "click"]) {
            native.dispatchEvent(new MouseEvent(type, {
              bubbles: true, composed: true, cancelable: true, view: window,
              button: 0, buttons: type === "mousedown" ? 1 : 0,
            }));
          }
        }
      }
    } else if (button.dataset.slot !== undefined) {
      if (api.actions.perform("shortcut", { index: Number(button.dataset.slot) })) pulseSlot(button);
      else feedback("Shortcut unavailable.");
    } else if (button.dataset.tab) {
      const source = provider("inventory");
      const tab = [...(source?.querySelectorAll(".tabs button[data-tab]") || [])]
        .find(item => item.dataset.tab === button.dataset.tab);
      if (!tab) return;
      tab.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, buttons: 1 }));
      selected = null;
      listKey = "";
      q(".contents").scrollTop = 0;
      drawPanel();
    } else if (button.dataset.entry !== undefined) {
      selected = Number(button.dataset.entry);
      drawSelection();
    } else if (button.dataset.command) {
      const entry = currentRows.find(row => row.id === selected && row.node.isConnected);
      if (!entry) return;
      const isSkills = panel === "skills";
      const type = button.dataset.command;
      if (type === "bind") {
        const assigned = api.actions.perform("shortcut:assign", {
          slot: Number(slotPicker.value), kind: isSkills ? "skill" : "item", id: entry.id,
        });
        feedback(assigned ? `Assigned to ${slotPicker.selectedOptions[0].textContent}.` : "This entry could not be assigned.");
      } else {
        const native = isSkills ? entry.node.querySelector(".icon, .name") : entry.node;
        if (!native) return;
        if (type === "use" && isSkills) choosePanel(null, true);
        native.dispatchEvent(new MouseEvent(type === "info" ? "contextmenu" : "dblclick", {
          bubbles: true, cancelable: true, button: type === "info" ? 2 : 0,
        }));
      }
    }
  });
  // Keep HUD interaction from becoming a world click or a camera drag.
  for (const event of ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "wheel", "contextmenu"]) {
    on(host, event, interaction => interaction.stopPropagation());
  }
  on(q(".appearance"), "change", event => chooseAppearance(event.target.value, true));
  on(root, "keydown", event => {
    if (event.key !== "Escape" || (gameMenu.hidden && !panel)) return;
    event.stopPropagation();
    event.preventDefault();
    if (!gameMenu.hidden) chooseMenu(false, true);
    else choosePanel(null, true);
  });
  api.on("map:leave", () => {
    playing = false;
    choosePanel(null);
    chooseMenu(false);
    setMode();
  });
  api.on("map:enter", render);
  const interval = setInterval(render, 150);
  api.cleanup(() => clearInterval(interval));
  render();
}
