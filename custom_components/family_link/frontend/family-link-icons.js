// Icon set "family_link": the Family Link kite, drawn as one monochrome path on the 24 grid, usable as family_link:logo anywhere an
// icon name is accepted. Loaded on every page by the integration, since the sidebar shows before any dashboard.
(() => {
  const LOGO = 'M11.62,1.05 L11.22,1.22 L11.00,1.39 L2.98,8.74 L2.75,9.01 L2.59,9.33 L11.62,8.65 Z M21.41,9.33 L21.25,9.01 L21.05,8.77 L13.00,1.39 L12.71,1.18 L12.38,1.05 L12.38,8.65 Z M17.93,14.99 L21.23,10.68 L21.39,10.39 L21.48,10.10 L12.38,9.41 L12.38,14.64 Z M2.52,10.10 L2.66,10.51 L2.81,10.74 L6.07,14.99 L11.62,14.64 L11.62,9.41 Z M12.38,21.72 L12.86,21.50 L13.12,21.26 L17.38,15.72 L12.38,15.40 Z M6.62,15.72 L10.88,21.26 L11.21,21.55 L11.62,21.72 L11.62,15.40 Z M1.96,18.06 L1.66,18.18 L1.45,18.32 L1.27,18.50 L1.00,18.87 L2.44,19.22 L3.27,20.39 L4.13,19.22 L6.54,22.46 L6.85,22.75 L7.14,22.90 L7.39,22.97 L7.64,23.00 L11.31,22.98 L11.64,22.89 L11.93,22.73 L12.18,22.50 L12.43,22.18 L12.09,22.22 L11.77,22.21 L11.38,22.12 L11.08,21.99 L10.80,21.81 L10.61,21.63 L10.00,20.85 L9.35,21.70 L7.01,18.54 L6.70,18.26 L6.40,18.10 L6.16,18.03 L5.91,18.00 L2.37,18.00 Z';
  const icons = { logo: LOGO };
  // Current frontend: window.customIcons[prefix] = { getIcon, getIconList }.
  window.customIcons = window.customIcons || {};
  window.customIcons.family_link = {
    getIcon: async (name) => ({ path: icons[name] || LOGO }),
    getIconList: async () => Object.keys(icons).map((name) => ({ name })),
  };
  // Older frontends: window.customIconsets[prefix] = async (name) => ({ path }).
  window.customIconsets = window.customIconsets || {};
  window.customIconsets.family_link = async (name) => ({ path: icons[name] || LOGO });

  // Home Assistant draws an icon whose set is not registered yet as a legacy <iron-icon> (blank), and ha-icon keeps
  // that legacy mode for good: the flag is only cleared for MDI icons, so even a later redraw stays blank. A sidebar
  // drawn before this module ran (first load, app resumed, panel added while the page was open) showed no emblem until
  // the page was reloaded. Two fixes: ha-icon clears the flag itself whenever the icon's set is known (patched once,
  // shared with the other icon sets), and the sidebar's icons stuck in legacy mode are drawn again — once evaluated
  // (updateComplete), each time the sidebar rebuilds its items, and when the page comes back to the foreground.
  const PREFIX = 'family_link:';
  customElements.whenDefined('ha-icon').then(() => {
    const proto = customElements.get('ha-icon')?.prototype;
    if (!proto || proto.__customIconsLegacyFix || typeof proto._loadIcon !== 'function') return;
    proto.__customIconsLegacyFix = true;
    const load = proto._loadIcon;
    proto._loadIcon = function (...args) {
      const prefix = String(this.icon || '').split(':')[0];
      if (prefix && window.customIcons?.[prefix]) this._legacy = false;
      return load.apply(this, args);
    };
  });
  const fix = async (el) => {
    await el.updateComplete;
    if (!el._legacy || !String(el.icon || '').startsWith(PREFIX)) return;
    const icon = el.icon;
    el._legacy = false;
    el.icon = '';
    requestAnimationFrame(() => {
      el.icon = icon;
    });
  };
  const fixAll = (root) => {
    for (const el of root?.querySelectorAll('ha-icon') || []) {
      if (String(el.icon || '').startsWith(PREFIX)) fix(el);
    }
  };
  const sidebarRoot = () =>
    document
      .querySelector('home-assistant')
      ?.shadowRoot?.querySelector('home-assistant-main')
      ?.shadowRoot?.querySelector('ha-sidebar')?.shadowRoot;
  // Until the sidebar exists (every 250 ms, up to 60 s), then for good: its icons fixed now and whenever it changes.
  const watch = (tries = 240) => {
    const root = sidebarRoot();
    if (!root) {
      if (tries > 1) setTimeout(() => watch(tries - 1), 250);
      return;
    }
    fixAll(root);
    if (root.__family_linkIconWatch) return;
    root.__family_linkIconWatch = true;
    let queued = 0;
    new MutationObserver(() => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        fixAll(root);
      });
    }).observe(root, { childList: true, subtree: true });
  };
  watch();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') watch(1);
  });
  // Home Assistant restarted or the connection came back: the sidebar may have been rebuilt without a page reload
  window.addEventListener('connection-status', (ev) => {
    if (ev.detail === 'connected') setTimeout(() => watch(20), 1000);
  });
})();
