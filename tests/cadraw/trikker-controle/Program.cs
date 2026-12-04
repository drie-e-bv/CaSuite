using System;using System.IO;using System.Linq;using System.Reflection;using System.Runtime.Loader;using System.Xml.Serialization;using System.Collections.Generic;
var dir="/home/claude/msi_x/files";var map=new Dictionary<string,string>();
foreach(var f in Directory.GetFiles(dir)){try{var n=AssemblyName.GetAssemblyName(f);map.TryAdd(n.Name!,f);}catch{}}
AssemblyLoadContext.Default.Resolving+=(ctx,n)=>map.TryGetValue(n.Name!,out var p)?ctx.LoadFromAssemblyPath(p):null;
var asm=AssemblyLoadContext.Default.LoadFromAssemblyPath(map["Bluebits.Trikker"]);
var t=asm.GetType("Bluebits.Trikker.Model.Document")!;
foreach(var m in t.GetMethods(BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Static|BindingFlags.Instance).Where(m=>m.Name=="Load"||m.Name=="AfterDeserialized"))Console.WriteLine("M "+m+" static="+m.IsStatic);
foreach(var path in args){try{var lm=t.GetMethods(BindingFlags.Public|BindingFlags.Static).First(m=>m.Name=="Load"&&m.GetParameters().Length>=1);
 var ps=lm.GetParameters();object?[] av=ps.Select(p=>p.ParameterType==typeof(string)?(object)path:p.ParameterType==typeof(Stream)?File.OpenRead(path):(p.HasDefaultValue?p.DefaultValue:null)).ToArray();
 var d=lm.Invoke(null,av);Console.WriteLine("LOAD OK "+Path.GetFileName(path)+" "+d);}catch(Exception e){var ie=e.InnerException??e;Console.WriteLine("LOAD FAIL "+path+": "+ie.GetType().Name+" "+ie.Message+"\n"+ie.StackTrace?.Split('\n').FirstOrDefault());}}
var ser=new XmlSerializer(t);
int unk=0;
ser.UnknownAttribute+=(s,e)=>{unk++;if(unk<40)Console.WriteLine($"UNKNOWN ATTR {e.Attr.Name}={e.Attr.Value} line {e.LineNumber}");};
ser.UnknownElement+=(s,e)=>{unk++;if(unk<40)Console.WriteLine($"UNKNOWN ELEM {e.Element.Name} line {e.LineNumber}");};
ser.UnknownNode+=(s,e)=>{if(e.NodeType!=System.Xml.XmlNodeType.Attribute&&e.NodeType!=System.Xml.XmlNodeType.Element){}};
foreach(var path in args){unk=0;
 try{using var fs=File.OpenRead(path);var doc=ser.Deserialize(fs)!;Console.WriteLine($"OK {Path.GetFileName(path)} unknown={unk}");
  var roots=(System.Collections.IEnumerable)t.GetProperty("RootNodes")!.GetValue(doc)!;
  void walk(object n,int d){var nt=n.GetType();string g(string p){try{return nt.GetProperty(p)?.GetValue(n)?.ToString()??"";}catch{return "?";}}
   var extra=nt.Name=="AutomatischeSchakelaar"?$" {g("NaamKring")} [{g("VasteLetter")}] {g("AantalPolen")} {g("NominaleStroomsterkte")}A curve={g("Uitschakelcurve")} dI={g("VerliesStroomsterkte")} type={g("VerliesstroomschakelaarType")}":nt.Name=="Leiding"?$" {g("GeleiderType")} {g("AantalGeleiders")}x{g("GeleiderDoorsnede")} buis={g("InBuis")}":nt.Name=="Contactdoos"?$" aant={g("Aantal")} kind={g("Kinderbescherming")} aarde={g("Beschermingsgeleider")}":nt.Name=="Lichtpunt"?$" type={g("Type")} aant={g("Aantal")} wand={g("Wandverlichting")}":nt.Name=="Schakelaar"?$" type={g("Type")} dim={g("Dimmer")}":nt.Name=="Toestel"?$" {g("Type")}":"";
   if(d<12)Console.WriteLine(new string(' ',d*2)+nt.Name+extra);
   var ch=nt.GetProperty("Children")?.GetValue(n) as System.Collections.IEnumerable; if(ch!=null)foreach(var c in ch)walk(c,d+1);}
  if(args.Length>0&&path.EndsWith(".trik")&&!path.Contains("Deblauwe"))foreach(var r in roots)walk(r,0); else Console.WriteLine("roots ok");
 }catch(Exception e){Console.WriteLine("FAIL "+path+": "+e.GetType().Name+" "+e.Message+" | "+e.InnerException?.Message);}}
