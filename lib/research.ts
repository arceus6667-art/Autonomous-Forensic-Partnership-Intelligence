import { researcher } from './publication-profile';
export { paperPath as paper } from './manuscript';
export const { name, institution, email } = researcher;
export const department = 'Department of ' + researcher.department;

export * from './research-content';
