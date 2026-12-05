// G1-01: ephemeral context, never writes to exam state or storage.
export function createContext(){return {mode:'independent',examId:'',subjectCode:'',name:''};}
export function selectMode(ctx,mode){if(!['linked','independent'].includes(mode))throw Error('Chế độ không hợp lệ');ctx.mode=mode;ctx.examId='';ctx.subjectCode='';return ctx;}
export function selectExam(ctx,id){ctx.examId=ctx.mode==='linked'?String(id||''):'';ctx.subjectCode='';}
