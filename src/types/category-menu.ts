export type CategoryFlyoutLink = {
  label: string;
  href: string;
};

export type CategoryMenuItem = {
  id: string;
  label: string;
  href: string;
  flyout?: CategoryFlyoutLink[];
};

export type CategoryMenu = {
  items: CategoryMenuItem[];
};