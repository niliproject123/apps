import type {InspectorNavigation as Navigation} from './useInspectorHistory';
export function InspectorNavigation({navigation}:{navigation:Navigation}){
 return <nav className="inspector-navigation" aria-label="Inspector history"><button disabled={!navigation.canBack} onClick={navigation.onBack} aria-label="Back to previous item">← Back</button><button disabled={!navigation.canForward} onClick={navigation.onForward} aria-label="Forward to next item">Forward →</button></nav>;
}
