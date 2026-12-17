import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Icon from '../ui/Icon';

/**
 * The avatar in the top bar: it opens a small menu with Profile, Settings and Log out.
 * Arrow keys move between the items, Escape or a click outside closes it, and focus goes back
 * to the avatar. current: 'profile' | 'settings' | other (that item is marked as the page).
 */
export default function UserMenu({ username, current, onProfile, onSettings, onLogout }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const itemsRef = useRef([]);

  const items = [
    { id: 'profile', icon: 'users', label: t('nav.profile'), run: onProfile },
    { id: 'settings', icon: 'settings', label: t('nav.settings'), run: onSettings },
    { id: 'logout', icon: 'logout', label: t('settings.logout'), run: onLogout, danger: true },
  ];

  useEffect(() => {
    if (!open) return undefined;
    itemsRef.current[0]?.focus();
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [open]);

  function close(focusButton = true) {
    setOpen(false);
    if (focusButton) buttonRef.current?.focus();
  }

  function onMenuKey(e) {
    const list = itemsRef.current.filter(Boolean);
    const i = list.indexOf(document.activeElement);
    const go = (n) => {
      e.preventDefault();
      list[(n + list.length) % list.length]?.focus();
    };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'Tab') close(false);
  }

  return (
    <div className="user-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`avatar press ${open || current === 'profile' || current === 'settings' ? 'on' : ''}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={t('nav.account')}
        title={username}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' && !open) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {(username || '?').slice(0, 1).toUpperCase()}
      </button>
      {open && (
        <div className="user-pop" role="presentation">
          <div className="user-pop-who" aria-hidden="true">
            <span className="user-pop-avatar">{(username || '?').slice(0, 1).toUpperCase()}</span>
            <b>{username}</b>
          </div>
          <ul
            className="user-pop-list"
            id={menuId}
            role="menu"
            aria-label={t('nav.account')}
            onKeyDown={onMenuKey}
          >
            {items.map((item, i) => (
              <li key={item.id} role="none">
                <button
                  ref={(el) => {
                    itemsRef.current[i] = el;
                  }}
                  type="button"
                  role="menuitem"
                  className={`user-pop-item ${item.danger ? 'danger' : ''} ${current === item.id ? 'on' : ''}`}
                  aria-current={current === item.id ? 'page' : undefined}
                  onClick={() => {
                    close(false);
                    item.run();
                  }}
                >
                  <Icon name={item.icon} size="sm" />
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
