// The grant tabs belong to training deployments only. The deployment type is the
// project module's exposed backend configuration (project_type); a missing value
// fails closed to WORK, as in the project module.
export const isTrainingDeployment = (manager) => manager?.getConf?.(
  'project_social_protection', 'project_type', 'WORK',
) === 'TRAINING';
