import {presetTopology} from './presetTopology';
import {largeCityPreset} from './largeCityPreset';
import {defaultScenario} from './scenarioDefault';
import type {ScenarioConfig} from './scenarioTypes';
export const presetNames=['Demo','Normal','Hot partition','Stuck partition','Consumer lag','Recovering consumer','High throughput','Many groups','Vehicle mix','Large city (15 services, 35 topics)'] as const;
export type PresetName=typeof presetNames[number];
const presetId=(name:string)=>name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
export function createPreset(name:PresetName):ScenarioConfig {
 const config=structuredClone(defaultScenario);config.metadata.name=name;config.metadata.id=presetId(name);
 if(name==='Large city (15 services, 35 topics)'){largeCityPreset(config);return config;}
 if(name==='Vehicle mix'){vehicleMix(config);return config;}
 presetTopology(config,name);
 if(name==='Normal')for(const group of config.topology.consumerGroups){config.state.consumerGroups[group.id]={lag:0,consumptionRate:group.topicIds.reduce((sum,id)=>sum+config.state.topics[id].messagesPerSecond,0)};}
 if(name==='Hot partition')config.state.topics.orders.partitionOverrides={'3':8500};
 // One stuck lane: shipping-orders is behind only on orders P2; analytics-orders is behind evenly on every lane.
 if(name==='Stuck partition'){config.state.consumerGroups['shipping-orders']={consumptionRate:8000,lag:20000,lagByPartition:{orders:[0,0,20000,0]}};config.state.consumerGroups['analytics-realtime']={consumptionRate:4500,lag:10000,lagByPartition:{orders:[2500,2500,2500,2500]}};}
 if(name==='Consumer lag')config.state.consumerGroups['notification-delivery']={lag:100000,consumptionRate:900};
 if(name==='Recovering consumer')config.state.consumerGroups['notification-delivery']={lag:50000,consumptionRate:12000};
 if(name==='High throughput'){config.state.topics.orders.messagesPerSecond=120000;config.state.topics.payments.messagesPerSecond=50000;config.state.topics.inventory.messagesPerSecond=40000;config.state.topics.fulfilments.messagesPerSecond=30000;}
 if(name==='Many groups')for(const [index,suffix] of ['archive'].entries()){const id=`analytics-${suffix}`;config.topology.consumerGroups.push({id,name:id,serviceId:'Analytics',topicIds:['orders'],consumerCount:2});config.state.consumerGroups[id]={consumptionRate:8000,lag:index*3000};}
 return config;
}
// Demo city plus two services; one topic per vehicle class (rates per partition, 2 partitions unless noted):
// inventory 0.8/s = scooter, fulfilments 60 = car, returns 300 = van, payments 1,500 = truck,
// orders (4 partitions) 5,300 = semi with 2 trailers. With the default semi capacity (2,500) a semi goes
// from 1 trailer straight to 3, so this preset raises it to 3,000: 5,000-5,500 msg/s gives 2 trailers.
// Returns reads orders and writes returns; Support and Inventory read returns, Support also payments,
// so the new roads cross the existing city. New campuses are placed automatically. Every group keeps up (lag 0).
function vehicleMix(config:ScenarioConfig){
 // A changed topology needs new campus/driveway space, including at startup.
 config.layout={services:{},terminals:{},topics:{},routes:{},overpasses:[]};
 const {topology,visualization}=config;
 topology.services.push({id:'Returns',name:'Returns'},{id:'Support',name:'Support'});
 topology.topics.push({id:'returns',name:'returns',partitionCount:2,replicationFactor:3});
 topology.producers.push({id:'returns-intake',serviceId:'Returns',topicId:'returns',producerCount:2});
 topology.consumerGroups.push(
  {id:'returns-orders',name:'returns-orders',serviceId:'Returns',topicIds:['orders'],consumerCount:2},
  {id:'support-cases',name:'support-cases',serviceId:'Support',topicIds:['returns','payments'],consumerCount:2},
  {id:'inventory-returns',name:'inventory-returns',serviceId:'Inventory',topicIds:['returns'],consumerCount:2});
 visualization.topicColors.returns='#c9a65b';
 visualization.serviceStyles.Returns={color:'#c98a5b',palette:['#f2c08a','#c98a5b','#9a6440'],art:'Office'};
 visualization.serviceStyles.Support={color:'#6f9cb8',palette:['#b4d6ea','#6f9cb8','#4d7590'],art:'Analytics'};
 const rates:Record<string,number>={inventory:1.6,fulfilments:120,returns:600,payments:3000,orders:21200};
 for(const [topic,rate] of Object.entries(rates)){if(!topology.topics.some(item=>item.id===topic))throw new Error(`Vehicle mix preset requires topic ${topic}`);config.state.topics[topic]={messagesPerSecond:rate};}
 config.visualization.vehicles.semi.messagesPerVehicle=3000;
 for(const group of config.topology.consumerGroups)config.state.consumerGroups[group.id]={lag:0,consumptionRate:group.topicIds.reduce((sum,id)=>sum+config.state.topics[id].messagesPerSecond,0)};
 // Two groups fall behind, so their docks show waiting queues and lag gauges:
 // Shipping on orders (2-trailer semis, 21,200/s in) and Support on returns + payments (3,600/s in).
 config.state.consumerGroups['shipping-orders']={lag:30000,consumptionRate:18000};
 config.state.consumerGroups['support-cases']={lag:12000,consumptionRate:2800};
}
// Opens a preset from the page address, e.g. /?preset=vehicle-mix. An unknown name stops startup with an error.
export function presetFromAddress():ScenarioConfig|null{
 const requested=new URLSearchParams(location.search).get('preset');
 if(requested===null)return null;
 const name=presetNames.find(item=>presetId(item)===requested);
 if(!name)throw new Error(`Unknown preset "${requested}". Available: ${presetNames.map(presetId).join(', ')}`);
 return createPreset(name);
}
