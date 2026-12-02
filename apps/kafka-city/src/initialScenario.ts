import type {ScenarioConfig,DerivedRenderModel} from './scenarioTypes';

// Browser startup publishes its worker result before loading the renderer.
// Direct module consumers can still construct the explicit default scenario.
export let initialScenario:{config:ScenarioConfig;model:DerivedRenderModel}|undefined;
export function setInitialScenario(config:ScenarioConfig,model:DerivedRenderModel){initialScenario={config,model};}
