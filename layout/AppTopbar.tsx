import Link from 'next/link';
import { classNames } from 'primereact/utils';
import React, { forwardRef, useContext, useImperativeHandle, useRef } from 'react';
import { AppTopbarRef } from '@/types';
import { LayoutContext } from './context/layoutcontext';
import { getCurrentUserEmail, isSuperAdmin } from '@/app/services/auth-session';
import authService from '@/app/services/auth.service';

const AppTopbar = forwardRef<AppTopbarRef>((props, ref) => {
    const { layoutState, onMenuToggle, showProfileSidebar } = useContext(LayoutContext);
    const menubuttonRef = useRef(null);
    const topbarmenuRef = useRef(null);
    const topbarmenubuttonRef = useRef(null);
    const email = getCurrentUserEmail();

    useImperativeHandle(ref, () => ({
        menubutton: menubuttonRef.current,
        topbarmenu: topbarmenuRef.current,
        topbarmenubutton: topbarmenubuttonRef.current
    }));

    return (
        <div className="layout-topbar">
            <Link href="/" className="layout-topbar-logo">
                <img src="/images/logo.svg" alt="" />
                <span className="brand-name">
                    Business<span>Ledger</span>
                </span>
            </Link>

            <button ref={menubuttonRef} type="button" className="p-link layout-menu-button layout-topbar-button" onClick={onMenuToggle} aria-label="Toggle menu">
                <i className="pi pi-bars" />
            </button>

            <button ref={topbarmenubuttonRef} type="button" className="p-link layout-topbar-menu-button layout-topbar-button" onClick={showProfileSidebar} aria-label="Account menu">
                <i className="pi pi-ellipsis-v" />
            </button>

            <div ref={topbarmenuRef} className={classNames('layout-topbar-menu', { 'layout-topbar-menu-mobile-active': layoutState.profileSidebarVisible })}>
                <span className="topbar-user">
                    <span className="topbar-avatar">{email.charAt(0).toUpperCase()}</span>
                    <span className="topbar-user-text">
                        <span className="topbar-user-email">{email}</span>
                        <span className="topbar-user-role">{isSuperAdmin() ? 'Unlimited access' : 'Business owner'}</span>
                    </span>
                </span>
                <Link href="/profile" className="p-link layout-topbar-button" title="My profile">
                    <i className="pi pi-user"></i>
                    <span>My profile</span>
                </Link>
                <button type="button" className="p-link layout-topbar-button" onClick={authService.logout} title="Sign out">
                    <i className="pi pi-sign-out"></i>
                    <span>Sign out</span>
                </button>
            </div>
        </div>
    );
});

AppTopbar.displayName = 'AppTopbar';

export default AppTopbar;
