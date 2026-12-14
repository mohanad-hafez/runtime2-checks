'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const {CONDITION,verifyBoundary}=require('./runtime2_web_fetch_mcp.cjs');
const SERVER='runtime2-source-fetch';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
// Pure prospective builder. This does not edit native config, launch a client, or grant admission.
function build({nativeConfigBytes,nativeConfigSha256,workerBytes,workerSha256,nodePath,workerPath,env,boundaryOptions={}}){
 assert(Buffer.isBuffer(nativeConfigBytes));assert.equal(hash(nativeConfigBytes),nativeConfigSha256,'Native gateway config changed');
 const config=JSON.parse(nativeConfigBytes);assert(config.mcpServers&&typeof config.mcpServers==='object'&&!Array.isArray(config.mcpServers));assert(!Object.hasOwn(config.mcpServers,SERVER),'Do not override an existing MCP server');
 assert(Buffer.isBuffer(workerBytes));assert.equal(hash(workerBytes),workerSha256,'Worker changed');
 assert(path.posix.isAbsolute(nodePath)&&!nodePath.includes('\n'));assert(path.posix.isAbsolute(workerPath)&&workerPath.endsWith('/runtime2_web_fetch_mcp.cjs')&&!workerPath.includes('\n'));
 const boundary=verifyBoundary({...boundaryOptions,env});
 const workerEnv={GITHUB_REPOSITORY:env.GITHUB_REPOSITORY,GH_AW_AWF_EXECUTION_COMPONENT:'agent',GH_AW_RUNTIME2_FETCH_CONDITION:CONDITION,GH_AW_RUNTIME2_ARM:env.GH_AW_RUNTIME2_ARM,GH_AW_RUNTIME2_AGENT_NETNS:boundary.agent_network_namespace,GH_AW_RUNTIME2_HOST_NETNS:boundary.host_network_namespace,GH_AW_RUNTIME2_AGENT_PID:env.GH_AW_RUNTIME2_AGENT_PID};
 for(const name of ['HTTPS_PROXY','https_proxy','HTTP_PROXY','http_proxy'])if(env[name]){const p=new URL(env[name]);assert(['http:','https:'].includes(p.protocol));assert(!p.username&&!p.password,'Proxy credentials must not be copied into config');workerEnv[name]=env[name];}
 const additional={mcpServers:{[SERVER]:{type:'local',command:nodePath,args:[workerPath],tools:['web_fetch'],env:workerEnv}}};
 return{condition:CONDITION,additional_config:additional,native_config_sha256:nativeConfigSha256,native_config_unchanged:true,only_added_tool:SERVER+'(web_fetch)',worker_sha256:workerSha256};
}
function supplementArguments(nativeArgv,configPath){assert(Array.isArray(nativeArgv)&&nativeArgv.every(x=>typeof x==='string'));assert(path.posix.isAbsolute(configPath)&&!configPath.includes('\n'));for(let i=0;i<nativeArgv.length;i++){const arg=nativeArgv[i];if(arg==='--')break;if(['--prompt','--prompt-file','--system-prompt','--system-prompt-file'].includes(arg)){assert(i+1<nativeArgv.length,'Missing prompt option value');i++;continue;}assert(arg!=='--additional-mcp-config'&&!arg.startsWith('--additional-mcp-config='),'Unexpected existing additional MCP config');if(arg==='--allow-tool'||arg.startsWith('--allow-tool=')){const grant=arg==='--allow-tool'?nativeArgv[++i]:arg.slice('--allow-tool='.length);assert(typeof grant==='string'&&grant.length>0,'Missing tool grant value');assert(!(grant.includes(SERVER)||grant=== '*'),'Duplicate adapter tool');}}return[...nativeArgv,'--additional-mcp-config','@'+configPath,'--allow-tool',SERVER+'(web_fetch)'];}
module.exports={SERVER,build,supplementArguments};
