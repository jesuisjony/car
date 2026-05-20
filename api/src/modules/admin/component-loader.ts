import type { ComponentLoader } from 'adminjs';

type LoadedAdminComponents = {
  AdminComponents: {
    Dashboard: string;
  };
  adminComponentLoader: ComponentLoader;
};

export async function loadAdminComponents(): Promise<LoadedAdminComponents> {
  const { ComponentLoader } = await import('adminjs');
  const componentLoader = new ComponentLoader();

  return {
    AdminComponents: {
      Dashboard: componentLoader.add('AdminDashboard', './components/dashboard.jsx'),
    },
    adminComponentLoader: componentLoader,
  };
}
