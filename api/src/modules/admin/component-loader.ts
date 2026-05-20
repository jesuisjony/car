import { ComponentLoader } from 'adminjs';

const componentLoader = new ComponentLoader();

export const AdminComponents = {
  Dashboard: componentLoader.add('AdminDashboard', './components/dashboard.jsx'),
};

export { componentLoader as adminComponentLoader };
