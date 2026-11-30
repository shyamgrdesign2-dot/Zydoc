export type { ChatEvidence as Evidence } from '../../lib/chat-api';
export type ChartBlock={kind:'chart';title:string;chart_type:'bar'|'horizontal_bar'|'line'|'table'|'stacked_bar'|'histogram'|'scatter'|'radar';x_label:string;unit:string;categories:string[];series:{label:string;values:(number|null)[]}[];evidence_id:string;note?:string|null;x_values?:(number|null)[]|null};
