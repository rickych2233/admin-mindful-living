import React from "react";
import { sidebarFooterItem, sidebarMainItems } from "./sidebarItems";
import logoSidebar from "../../assets/SATYATECH-LOGO-SIDE_BAR.svg";

function Icon({ type }) {
  const paths = {
    grid: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
    book: "M5.5 5.5a2 2 0 0 1 2-2H20v15H7.5a2 2 0 0 0-2 .5V5.5Zm0 0v13a2 2 0 0 1-2-2v-10a2 2 0 0 1 2-2Zm5 1.5h7M10.5 10h7",
    clipboard: "M9 4h6a2 2 0 0 1 2 2v14H7V6a2 2 0 0 1 2-2Zm-1 6h8m-8 4h6M10 2h4",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
    users: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-1a2.5 2.5 0 1 0 0-5M3 20a6 6 0 0 1 12 0m2 0a5 5 0 0 1 4-4.9",
    note: "M7 4.5h8a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Zm3.5 0V3h3v1.5M8.5 9h5M8.5 12h7M8.5 15h4.5",
    folder: "M3.5 7.5h5l1.5 2h9v9a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2v-11a2 2 0 0 1 2-2Z",
    shield: "M12 3.5 18 6v5.5c0 4-2.7 7-6 9-3.3-2-6-5-6-9V6l6-2.5Zm-2 8.5 1.7 1.7L14.8 10.6",
    layers: "M12 4 4 8l8 4 8-4-8-4Zm-8 8 8 4 8-4M4 16l8 4 8-4",
    logout: "M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4m3-5 4-4-4-4m-6 4h10",
    bell: "M12 4a5 5 0 0 0-5 5v3.5L5.5 16h13L17 12.5V9a5 5 0 0 0-5-5Zm-2 12a2 2 0 0 0 4 0",
  };

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" role="img">
      <path d={paths[type]} />
    </svg>
  );
}

function SidebarNav({
  activeItem = "dashboard",
  isOpen = false,
  isCollapsed = false,
  onToggleCollapse = () => { },
  onClose = () => { },
  onSelectItem = () => { },
  onLogout = () => { },
  onProfileClick = () => { },
}) {
  return (
    <div className={`sidebar-wrapper${isOpen ? " is-open" : ""}${isCollapsed ? " is-collapsed" : ""}`}>
      <button type="button" className="sidebar-collapse-btn" aria-label="Collapse sidebar" onClick={onToggleCollapse}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points={isCollapsed ? "9 18 15 12 9 6" : "15 18 9 12 15 6"} />
        </svg>
      </button>
      <aside className="sidebar-nav">
        <div>
          <div className="sidebar-brand-row" style={{ marginBottom: '8px' }}>
            <div className="brand-row">
              <img src={logoSidebar} alt="Satyatech Logo" style={{ width: '205px', height: 'auto', display: 'block' }} />
            </div>

            <button type="button" className="sidebar-close" aria-label="Close navigation" onClick={onClose}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </div>

          <div className="profile-row" onClick={onProfileClick} style={{ cursor: "pointer" }} role="button" tabIndex={0}>
            <div className="avatar-icon-img" aria-hidden="true" style={{ padding: 0, overflow: 'hidden', background: '#9C62FF' }}>
              <img src="https://i.pravatar.cc/150?img=11" alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
            <div>
              <p className="profile-name">Adrian Halim</p>
              <p className="profile-mail">adrianhalim@email.com</p>
            </div>
          </div>

          <nav className="menu-list" aria-label="Sidebar menu">
            {sidebarMainItems.map((item) => (
              <button
                type="button"
                key={item.id}
                className={`menu-item${activeItem === item.id ? " is-active" : ""}`}
                aria-current={activeItem === item.id ? "page" : undefined}
                onClick={() => onSelectItem(item.id)}
              >
                <Icon type={item.icon} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <button type="button" className="menu-item menu-item-logout" onClick={onLogout}>
          <Icon type={sidebarFooterItem.icon} />
          <span>{sidebarFooterItem.label}</span>
        </button>
      </aside>
    </div>
  );
}

export default SidebarNav;
