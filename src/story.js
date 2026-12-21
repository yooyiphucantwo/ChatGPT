export class StoryEngine {
  constructor(graph, hooks={}) {this.graph=graph;this.hooks=hooks;this.stage=0;this.selection=[];this.current=null;this.completed=false;this.result=null;}
  start(){this.stage=1;this.current=this.graph.nodes[this.graph.rootChoices[0].id];this.render();}
  render(){const node=this.current;if(!node)return;this.hooks.render?.({stage:this.stage,node,choices:this.stage===1?this.graph.rootChoices:node.choices,selection:[...this.selection]});}
  choose(id){if(this.completed)return;let node=this.graph.nodes[id];if(!node)return;this.selection.push(id);this.current=node;if(this.stage<3){this.stage++;this.render();}else{this.completed=true;this.result={route:this.selection.join(' → '),ending:node.message};this.hooks.complete?.(this.result);}}
}
