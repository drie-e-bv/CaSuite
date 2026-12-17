// Controle van een .trik-bestand met Trikkers eigen code (17/12/2026, Trikker 1.5.98).
// Gebruik: dotnet bin/Release/net8.0/trikval.dll <map met Bluebits.Trikker.exe> bestand1.trik bestand2.trik ...
// Trikker 1.5.98 gebruikt WPF/WinForms/System.Drawing (Windows). Op Linux vervangen de lege onderdelen in stubs/
// die Windows-bibliotheken; het inlezen van het bestand zelf (XmlSerializer + Document.Load) is Trikkers echte code.
// DESER = Trikkers vooraf gemaakte XmlSerializer; LOAD = Document.Load(pad), zoals Bestand > Openen.
// Een echt Trikker-bestand met een PDF-achtergrond geeft LOAD FAIL in bgu/Pdf (tekenen van de PDF zit in de stub), dat is normaal.
using System.Reflection;using System.Runtime.Loader;using System.Xml.Serialization;
var dir=args[0];var map=new Dictionary<string,string>();
foreach(var f in Directory.GetFiles(dir)){try{var n=AssemblyName.GetAssemblyName(f);map.TryAdd(n.Name!,f);}catch{}}
var hier=AppContext.BaseDirectory;var stubs=Path.GetFullPath(Path.Combine(hier,"../../../stubs"));
foreach(var s in new[]{"WindowsBase","System.Drawing","PresentationFramework","System.Windows.Forms"})map[s]=Path.Combine(stubs,s,"bin/Release/net8.0",s+".dll");
var alc=new Ctx(map);AssemblyLoadContext.Default.Resolving+=(c,n)=>map.TryGetValue(n.Name!,out var pp)?alc.LoadFromAssemblyPath(pp):null;
var asm=alc.LoadFromAssemblyPath(map["Bluebits.Trikker"]);
var t=asm.GetType("Bluebits.Trikker.Model.Document")!;
var sa=alc.LoadFromAssemblyPath(map["Bluebits.Trikker.XmlSerializers"]);
var ct=sa.GetTypes().First(x=>x.Name=="XmlSerializerContract");
var ser=((XmlSerializerImplementation)Activator.CreateInstance(ct)!).GetSerializer(t)!;
var load=t.GetMethod("Load",BindingFlags.Public|BindingFlags.Static,new[]{typeof(string)})!;
int fout=0;
foreach(var path in args.Skip(1)){
 try{using var fs=File.OpenRead(path);ser.Deserialize(fs);Console.WriteLine("DESER OK "+Path.GetFileName(path));}
 catch(Exception e){fout++;var ie=e;while(ie.InnerException!=null){Console.WriteLine("  "+ie.Message);ie=ie.InnerException;}Console.WriteLine("DESER FAIL "+Path.GetFileName(path)+": "+ie.GetType().Name+" "+ie.Message);}
 try{load.Invoke(null,new object[]{path});Console.WriteLine("LOAD OK "+Path.GetFileName(path));}
 catch(Exception e){fout++;var ie=e.InnerException??e;Console.WriteLine("LOAD FAIL "+Path.GetFileName(path)+": "+ie.GetType().Name+" "+ie.Message+" @ "+ie.StackTrace?.Split('\n').FirstOrDefault()?.Trim());}
}
return fout==0?0:1;
class Ctx:AssemblyLoadContext{Dictionary<string,string> m;public Ctx(Dictionary<string,string> m){this.m=m;}protected override Assembly? Load(AssemblyName n){if(m.TryGetValue(n.Name!,out var p)&&File.Exists(p))return LoadFromAssemblyPath(p);return null;}}
