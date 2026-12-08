// The grant tabs belong to training deployments only. The project module owns the
// deployment type and publishes its check as a ref; without that module the tabs stay hidden.
export const TRAINING_DEPLOYMENT_REF = 'projectSocialProtection.isTrainingDeployment';

export const isTrainingDeployment = (manager) => {
  const check = manager?.getRef?.(TRAINING_DEPLOYMENT_REF);
  return typeof check === 'function' && check(manager) === true;
};
