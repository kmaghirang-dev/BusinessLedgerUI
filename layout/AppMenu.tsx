import React from 'react';
import AppMenuitem from './AppMenuitem';
import { AppMenuItem } from '@/types';
import { isSuperAdmin } from '@/app/services/auth-session';

const model: AppMenuItem[] = [
    {
        label: 'Overview',
        items: [{ label: 'Dashboard', icon: 'pi pi-fw pi-th-large', to: '/' }]
    },
    {
        label: 'Bookkeeping',
        items: [
            { label: 'Business Ledger', icon: 'pi pi-fw pi-book', to: '/ledger' },
            { label: 'Reports', icon: 'pi pi-fw pi-chart-bar', to: '/reports' }
        ]
    }
];

// Shown to SuperAdmin only; the API also restricts these endpoints by role.
const adminMenu: AppMenuItem = {
    label: 'Administration',
    items: [
        { label: 'Master Data', icon: 'pi pi-fw pi-sliders-h', to: '/dropdowns' },
        { label: 'User Roles', icon: 'pi pi-fw pi-users', to: '/user-roles' }
    ]
};

const accountMenu: AppMenuItem = {
    label: 'Account',
    items: [{ label: 'My Profile', icon: 'pi pi-fw pi-user', to: '/profile' }]
};

const AppMenu = () => {
    const items = [...model, ...(isSuperAdmin() ? [adminMenu] : []), accountMenu];

    return (
        <ul className="layout-menu">
            {items.map((item, i) => (
                <AppMenuitem item={item} root={true} index={i} key={item.label} />
            ))}
        </ul>
    );
};

export default AppMenu;
