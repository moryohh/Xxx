import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Alert,BackHandler,Image,Pressable,SafeAreaView,ScrollView,StatusBar,StyleSheet,Text,View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {WebView} from 'react-native-webview';
import Svg,{Path} from 'react-native-svg';
import {subjects} from './src/data/curricula';
import {lessons} from './src/data/lessonIndex';

const C={navy:'#0f172a',blue:'#0ea5e9',ink:'#1e293b',muted:'#64748b',line:'#e2e8f0',bg:'#f8fafc',green:'#059669'};
const normalizeLatex=value=>String(value||'')
 .replace(/\u000c(?=rac\b)/g,'\\f')
 .replace(/&(?:amp;)?lt;/gi,'<').replace(/&(?:amp;)?gt;/gi,'>')
 .replace(/&(?:amp;)?#x27;|&#39;|&apos;/gi,"'").replace(/&amp;/gi,'&')
 .replace(/\\{2,}(?=[()[\]A-Za-z])/g,'\\').replace(/\\+\s+(?=[()[\]])/g,'\\');
const preserveArabicFormulaSpacing=value=>normalizeLatex(value)
 .replace(/\\text\{([^{}]*[\u0600-\u06ff][^{}]*)\}/gu,'$1')
 .replace(/[\u0600-\u06ff][\u0600-\u06ff\s،؛:؟.-]*/gu,run=>{
   const leading=/^\s/u.test(run)?'\\ ':'',trailing=/\s$/u.test(run)?'\\ ':'';
   const words=run.trim().split(/\s+/u).filter(Boolean);
   return words.length?leading+words.map(word=>'\\text{'+word+'}').join('\\ ')+trailing:run;
 });
const fileData=f=>lessons[f]||[];
const htmlJson=v=>JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
const info=v=>typeof v==='string'?{file:v,label:'صفحة '+((v.match(/^page_(\d+)/)||[])[1]||'?')}:v;

function Formula({value}){
 const [failed,setFailed]=useState(false),formula=preserveArabicFormulaSpacing(value).replace(/\{(q[^{}]+)\}/g,'{?}');
 const html='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"><style>html,body{margin:0;background:transparent}body{display:flex;justify-content:center;align-items:center;min-height:65px}.m{font-size:21px;text-align:center;direction:ltr}</style></head><body><div id="m" class="m"></div><script src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script><script>try{katex.render('+htmlJson(formula)+',document.getElementById("m"),{throwOnError:false,strict:false,trust:false,displayMode:true})}catch(e){document.getElementById("m").textContent='+htmlJson(formula)+'}</script></body></html>';
 return <View style={S.formula}>{failed?<Text style={S.fallback}>{formula}</Text>:<WebView source={{html,baseUrl:'https://cdn.jsdelivr.net'}} originWhitelist={['*']} javaScriptEnabled domStorageEnabled={false} mixedContentMode="never" allowFileAccess={false} allowUniversalAccessFromFileURLs={false} javaScriptCanOpenWindowsAutomatically={false} setSupportMultipleWindows={false} scrollEnabled={false} onError={()=>setFailed(true)} onHttpError={()=>setFailed(true)} onShouldStartLoadWithRequest={r=>r.url==='about:blank'||r.url.startsWith('https://cdn.jsdelivr.net/')} style={S.web}/>}</View>;
}
function Board(){
 const [paths,setPaths]=useState([]),[color,setColor]=useState('#111827'),current=useRef('');
 const start=e=>{const p=e.nativeEvent;current.current='M'+p.locationX+' '+p.locationY;setPaths(a=>[...a,{d:current.current,color}]);};
 const move=e=>{if(!current.current)return;const p=e.nativeEvent;current.current+=' L'+p.locationX+' '+p.locationY;setPaths(a=>a.map((v,i)=>i===a.length-1?{...v,d:current.current}:v));};
 return <View style={S.card}><View style={S.row}><Text style={S.section}>السبورة</Text><Pressable onPress={()=>setPaths([])}><Text style={S.link}>مسح</Text></Pressable></View>
 <View style={S.canvas} onStartShouldSetResponder={()=>true} onMoveShouldSetResponder={()=>true} onResponderGrant={start} onResponderMove={move} onResponderRelease={()=>{current.current='';}} onResponderTerminate={()=>{current.current='';}}>
 <Svg width="100%" height="100%" pointerEvents="none">{paths.map((p,i)=><Path key={i} d={p.d} stroke={p.color} strokeWidth="3" strokeLinecap="round" fill="none"/>)}</Svg>
 {!paths.length&&<Text style={S.canvasHint}>ارسم خطوات الحل بإصبعك</Text>}</View>
 <View style={S.row}>{['#111827','#e11d48','#2563eb','#059669'].map(v=><Pressable key={v} onPress={()=>setColor(v)} style={[S.dot,{backgroundColor:v}]}/>)}<Pressable onPress={()=>setPaths(a=>a.slice(0,-1))}><Text style={S.link}>تراجع</Text></Pressable></View></View>;
}
function Button({title,onPress,tone='blue',disabled=false}){return <Pressable disabled={disabled} onPress={onPress} style={[S.button,tone==='dark'&&S.dark,tone==='green'&&S.green,tone==='light'&&S.light,disabled&&S.disabled]}><Text style={[S.buttonText,tone==='light'&&S.lightText]}>{title}</Text></Pressable>;}

export default function App(){
 const [screen,setScreen]=useState('subjects'),[subject,setSubject]=useState(null),[chapter,setChapter]=useState(null),[topic,setTopic]=useState(null);
 const [file,setFile]=useState(null),[qIndex,setQIndex]=useState(0),[problem,setProblem]=useState(null),[answers,setAnswers]=useState({});
 const [active,setActive]=useState(null),[apples,setApples]=useState(100),[hearts,setHearts]=useState(10),[hint,setHint]=useState('');
 const [ready,setReady]=useState(false),[loading,setLoading]=useState(false);
 const back=()=>{if(active){setActive(null);return true;}if(screen==='solver')setScreen('exercises');else if(screen==='exercises')setScreen('topics');else if(screen==='topics')setScreen('chapters');else if(screen==='chapters'){setScreen('subjects');setSubject(null);}else return false;return true;};
 useEffect(()=>{const x=BackHandler.addEventListener('hardwareBackPress',back);return()=>x.remove();},[screen,active]);
 useEffect(()=>{if(!file)return;setLoading(true);setReady(false);setProblem(fileData(file)[qIndex]||null);setAnswers({});setActive(null);setHint('');
 AsyncStorage.getItem('progress:'+file+':'+qIndex).then(v=>{if(v)setAnswers(JSON.parse(v));}).catch(()=>{}).finally(()=>{setReady(true);setLoading(false);});},[file,qIndex]);
 useEffect(()=>{if(file&&ready)AsyncStorage.setItem('progress:'+file+':'+qIndex,JSON.stringify(answers)).catch(()=>{});},[answers,file,qIndex,ready]);
 const exercises=useMemo(()=>topic?topic.files.flatMap(v=>{const f=info(v);return fileData(f.file).map((q,i)=>({...f,question:q,questionIndex:i}));}):[],[topic]);
 const inputs=problem?problem.steps.flatMap(x=>x.inputs||[]):[],solved=inputs.filter(x=>answers[x.id]!==undefined&&answers[x.id]!=='').length,progress=inputs.length?Math.round(solved/inputs.length*100):0;
 const openStep=problem?problem.steps.findIndex(x=>(x.inputs||[]).some(i=>!answers[i.id])):-1,stepIndex=problem?(openStep<0?problem.steps.length-1:openStep):0;
 const current=problem?.steps?.[stepIndex],visible=problem?.steps?.slice(0,stepIndex+1)||[];
 const home=()=>{setScreen('subjects');setSubject(null);setChapter(null);setTopic(null);setFile(null);setProblem(null);setActive(null);};
 const openExercise=x=>{setFile(x.file);setQIndex(x.questionIndex);setScreen('solver');};
 const choose=v=>{if(!active)return;if(String(v)===String(active.correct_value)){setAnswers(a=>({...a,[active.id]:String(v)}));setActive(null);setHint('');}else{setHearts(a=>Math.max(0,a-1));Alert.alert('إجابة غير صحيحة','حاول مرة أخرى.');}};
 const useHint=()=>{if(!active){Alert.alert('اختر خانة','اضغط على خانة الإجابة أولاً.');return;}if(apples<2){Alert.alert('رصيد غير كافٍ','تحتاج إلى تفاحتين.');return;}setApples(a=>a-2);setHint(active.hint||'راجع شرح الخطوة الحالية.');};
 const useHelp=()=>{if(!active){Alert.alert('اختر خانة','اضغط على خانة الإجابة أولاً.');return;}if(apples<4){Alert.alert('رصيد غير كافٍ','تحتاج إلى أربع تفاحات.');return;}setApples(a=>a-4);setAnswers(a=>({...a,[active.id]:String(active.correct_value)}));setActive(null);setHint('');};
 return <SafeAreaView style={S.safe}><StatusBar backgroundColor={C.navy} barStyle="light-content"/>
 <View style={S.header}><View style={S.row}><Text style={S.heart}>♥ {hearts}</Text><Text style={S.apple}>🍏 {apples}</Text></View><Text style={S.brand}>حل معي</Text><Pressable onPress={home}><Text style={S.home}>الرئيسية</Text></Pressable></View>
 {screen!=='subjects'&&<View style={S.subhead}><Pressable onPress={back}><Text style={S.link}>→ رجوع</Text></Pressable><Text style={S.subTitle}>{screen==='chapters'?subject?.subtitle:screen==='topics'?chapter?.title:screen==='exercises'?topic?.name:'حل خطوة بخطوة'}</Text></View>}
 {screen==='subjects'&&<ScrollView contentContainerStyle={S.page}><View style={S.hero}><Text style={S.heroTitle}>اختر المادة</Text><Text style={S.muted}>المنهاج العراقي التفاعلي — اختر المادة للبدء</Text></View>
 {subjects.map(x=><Pressable key={x.id} onPress={()=>{setSubject(x);setScreen('chapters');}} style={S.subject}><Text style={S.subjectIcon}>{x.icon}</Text><View style={S.copy}><Text style={S.title}>{x.title}</Text><Text style={S.muted}>{x.subtitle}</Text></View><Text style={S.chevron}>‹</Text></Pressable>)}
 <Text style={S.offline}>بيانات المواد والتمارين محفوظة داخل التطبيق وتعمل دون اتصال.</Text></ScrollView>}
 {screen==='chapters'&&<ScrollView contentContainerStyle={S.page}>{(subject?.curriculum||[]).map(x=><Pressable key={x.id} onPress={()=>{setChapter(x);setScreen('topics');}} style={S.listCard}><Text style={S.title}>{x.title}</Text><Text style={S.muted}>{x.topics?.length||0} موضوع</Text></Pressable>)}</ScrollView>}
 {screen==='topics'&&<ScrollView contentContainerStyle={S.page}>{(chapter?.topics||[]).map((x,i)=><Pressable key={x.id||x.name} onPress={()=>{setTopic(x);setScreen('exercises');}} style={S.listCard}><Text style={S.num}>{i+1}</Text><View style={S.copy}><Text style={S.title}>{x.name}</Text><Text style={S.muted}>{x.files.length} ملف تمارين</Text></View><Text style={S.chevron}>‹</Text></Pressable>)}</ScrollView>}
 {screen==='exercises'&&<ScrollView contentContainerStyle={S.page}>{!exercises.length&&<Text style={S.empty}>لا توجد تمارين في هذا الموضوع.</Text>}
 {exercises.map((x,i)=><Pressable key={x.file+':'+x.questionIndex} onPress={()=>openExercise(x)} style={S.listCard}><Text style={S.num}>{i+1}</Text><View style={S.copy}><Text style={S.title} numberOfLines={2}>{x.question.title||x.question.question_text||'تمرين'}</Text><Text style={S.muted}>{x.question.number||('السؤال '+(x.questionIndex+1))}</Text></View><Text style={S.chevron}>‹</Text></Pressable>)}</ScrollView>}
 {screen==='solver'&&<ScrollView contentContainerStyle={S.solver}>{loading||!ready?<Text style={S.empty}>جاري فتح التمرين…</Text>:!problem?<Text style={S.empty}>تعذر العثور على بيانات التمرين.</Text>:<>
 <View style={S.card}><View style={S.row}><Text style={S.section}>التمرين {qIndex+1}</Text><Text style={S.success}>{progress}%</Text></View><View style={S.track}><View style={[S.fill,{width:progress+'%'}]}/></View></View>
 <View style={S.card}><Text style={S.problemTitle}>{problem.title||problem.question_text}</Text>{(problem.image_urls||[problem.image_url,problem.diagram_url]).filter(Boolean).slice(0,4).map((url,i)=><Image key={url+i} source={{uri:url}} style={S.image} resizeMode="contain"/>)}</View>
 {visible.map((step,i)=>{const formula=String(step.html_structure||'').replace(/\{(q[^{}]+)\}/g,(m,id)=>answers[id]?'{'+answers[id]+'}':'{?}');return <View key={step.step_id||i} style={S.card}>
 <Text style={S.stepTitle}>{step.title||('الخطوة '+(i+1))}</Text>{step.explanation?<Text style={S.explanation}>{step.explanation}</Text>:null}{formula?<Formula value={formula}/>:null}
 {(step.inputs||[]).map(x=><Pressable key={x.id} onPress={()=>{setActive(x);setHint('');}} style={[S.input,answers[x.id]&&S.answered,active?.id===x.id&&S.active]}><Text style={S.inputText}>{x.label||'الإجابة'}: {answers[x.id]||'اضغط لاختيار الإجابة'}</Text></Pressable>)}</View>;})}
 <View style={S.card}><Text style={S.section}>أدوات المساعدة</Text><View style={S.row}><Button title="تلميح (-2)" tone="light" onPress={useHint}/><Button title="مساعدة (-4)" tone="green" onPress={useHelp}/></View>{hint?<Text style={S.hint}>{hint}</Text>:null}{progress===100?<Text style={S.success}>أحسنت! أكملت التمرين 🎉</Text>:<Text style={S.muted}>اختر خانة الإجابة ثم حدد القيمة الصحيحة.</Text>}</View>
 <Board/><View style={S.row}><Button title="التمرين التالي" disabled={qIndex+1>=fileData(file).length} onPress={()=>setQIndex(x=>x+1)}/><Button title="قائمة التمارين" tone="dark" onPress={()=>setScreen('exercises')}/></View>
 </>}</ScrollView>}
 {active&&<View style={S.overlay}><Pressable style={S.backdrop} onPress={()=>setActive(null)}/><View style={S.sheet}><Text style={S.sheetTitle}>{active.label||'اختر الإجابة الصحيحة'}</Text>{(active.allowed_keys||[]).map((v,i)=><Pressable key={String(v)+i} onPress={()=>choose(v)} style={S.option}><Text style={S.optionText}>{String(v)}</Text></Pressable>)}<Button title="إغلاق" tone="dark" onPress={()=>setActive(null)}/></View></View>}
 </SafeAreaView>;
}

const S=StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},header:{minHeight:58,backgroundColor:C.navy,paddingHorizontal:13,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'},row:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:8},heart:{color:'#fb7185',backgroundColor:'#351b2b',padding:8,borderRadius:18,fontWeight:'900'},apple:{color:'#34d399',backgroundColor:'#12382f',padding:8,borderRadius:18,fontWeight:'900'},brand:{color:'#fff',fontWeight:'900',fontSize:17},home:{color:'#fff',fontWeight:'800',padding:8},
 subhead:{padding:13,backgroundColor:'#fff',borderBottomWidth:1,borderColor:C.line,flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between'},subTitle:{color:C.ink,fontWeight:'800',textAlign:'right',flex:1,marginRight:10},page:{padding:15,paddingBottom:35,gap:11},solver:{padding:13,paddingBottom:45,gap:11},hero:{alignItems:'center',paddingVertical:28,gap:8},heroTitle:{color:C.navy,fontSize:25,fontWeight:'900'},muted:{color:C.muted,fontSize:12,textAlign:'right',lineHeight:22},
 subject:{minHeight:86,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:17,padding:15,flexDirection:'row-reverse',alignItems:'center',gap:12},subjectIcon:{width:48,height:48,borderRadius:14,backgroundColor:'#e0f2fe',color:C.blue,textAlign:'center',textAlignVertical:'center',fontSize:22,fontWeight:'900',paddingTop:8},copy:{flex:1,gap:4},title:{color:C.ink,fontSize:15,fontWeight:'800',textAlign:'right'},chevron:{color:C.blue,fontSize:29,fontWeight:'900'},offline:{color:C.green,backgroundColor:'#ecfdf5',padding:12,borderRadius:12,textAlign:'center',lineHeight:23},
 listCard:{minHeight:68,backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:14,padding:13,flexDirection:'row-reverse',alignItems:'center',gap:10},num:{width:30,textAlign:'center',color:C.blue,fontWeight:'900',fontSize:17},empty:{color:C.muted,textAlign:'center',padding:28},
 card:{backgroundColor:'#fff',borderWidth:1,borderColor:C.line,borderRadius:15,padding:13,gap:10},section:{color:C.navy,fontWeight:'900',fontSize:15,textAlign:'right'},success:{color:C.green,fontWeight:'900'},track:{height:8,borderRadius:8,backgroundColor:C.line,overflow:'hidden'},fill:{height:8,backgroundColor:C.green},problemTitle:{color:C.navy,fontSize:16,fontWeight:'900',textAlign:'right',lineHeight:28},image:{width:'100%',height:160,backgroundColor:C.bg},stepTitle:{color:C.blue,fontWeight:'900',textAlign:'right'},explanation:{color:C.ink,textAlign:'right',fontSize:14,lineHeight:25},
 formula:{minHeight:76,backgroundColor:C.bg,borderRadius:10,overflow:'hidden'},web:{height:78,backgroundColor:'transparent'},fallback:{fontSize:12,color:C.muted,textAlign:'center',padding:7},input:{borderWidth:1.5,borderColor:'#fca5a5',backgroundColor:'#fff7f7',padding:11,borderRadius:10},answered:{borderColor:'#6ee7b7',backgroundColor:'#ecfdf5'},active:{borderColor:C.blue,backgroundColor:'#eff6ff'},inputText:{color:C.ink,fontWeight:'800',textAlign:'right'},hint:{color:'#3730a3',backgroundColor:'#eef2ff',padding:11,borderRadius:10,textAlign:'right',lineHeight:24},
 button:{flex:1,minHeight:43,backgroundColor:C.blue,borderRadius:10,alignItems:'center',justifyContent:'center',padding:9},dark:{backgroundColor:C.navy},green:{backgroundColor:C.green},light:{backgroundColor:'#eef2ff',borderWidth:1,borderColor:'#c7d2fe'},buttonText:{color:'#fff',fontWeight:'900',fontSize:13,textAlign:'center'},lightText:{color:'#3730a3'},disabled:{opacity:.4},
 canvas:{height:180,borderWidth:1,borderColor:'#cbd5e1',borderRadius:10,overflow:'hidden'},canvasHint:{position:'absolute',top:75,alignSelf:'center',color:'#94a3b8',fontSize:12},dot:{width:24,height:24,borderRadius:12},link:{color:C.blue,fontWeight:'900',fontSize:12},
 overlay:{...StyleSheet.absoluteFillObject,justifyContent:'flex-end',zIndex:20},backdrop:{...StyleSheet.absoluteFillObject,backgroundColor:'#0008'},sheet:{backgroundColor:'#fff',borderTopLeftRadius:22,borderTopRightRadius:22,padding:17,gap:9,maxHeight:'75%'},sheetTitle:{fontSize:18,color:C.navy,fontWeight:'900',textAlign:'right'},option:{backgroundColor:C.bg,borderWidth:1,borderColor:C.line,borderRadius:10,padding:12},optionText:{color:C.ink,fontSize:16,fontWeight:'900',textAlign:'center'}
});
