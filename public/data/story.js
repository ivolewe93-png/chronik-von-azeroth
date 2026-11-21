/* Texte der Startseite – Allgemeinwissen, das beide Seiten kennen */
const LAND = {
  sections:[
   ["Eine Welt mit Seele","Unter Gebirgen und Ozeanen, tiefer als jede Mine und jede Gruft, schlummert ein Herz. Die Schamanen spüren seinen Schlag, die Weisen nennen es die Seele der Welt. Azeroth ist kein toter Fels. Sie lebt, sie träumt, und jede Wunde, die man ihr schlägt, schmerzt bis in ihren Kern."],
   ["Die Große Teilung","Vor mehr als zehntausend Jahren lag nur ein einziger Kontinent unter dem Himmel. Dann zogen die Hochgeborenen mit ihrer maßlosen Magie den Blick der Brennenden Legion auf sich. Im Krieg der Ahnen zerbrach die Welt. Das Meer stürzte über Reiche und Tempel, und wo einst der Brunnen der Ewigkeit leuchtete, tobt bis heute der Mahlstrom."],
   ["Viele Völker","Menschen und Zwerge, Orcs und Elfen, Tauren, Trolle, Gnome und Goblins und viele mehr. Manche wurden in Azeroths Erde geboren. Andere kamen durch dunkle Portale, in Schiffen aus Licht zwischen den Sternen oder stiegen aus den Tiefen der Welt empor. Jedes Volk trägt seine eigenen Lieder, seine eigenen Götter und seine eigenen Narben."],
   ["Magie in allem","Das Heilige Licht und die flüsternde Leere. Die arkanen Künste, die Kraft der Wildnis und der Zorn der Elemente. Das grüne Feuer der Dämonen und der eisige Griff des Todes. Magie durchdringt Azeroth wie Blut einen Körper. Doch jede Macht fordert ihren Preis, und die Geschichte ist voll von Helden, die zu tief schöpften und als Schatten ihrer selbst zurückkehrten."],
   ["Zeitalter des Krieges","Dreimal fiel die Brennende Legion über die Welt her. Die Geißel des Lichkönigs ließ ganze Königreiche verrotten, und Todesschwinge, der Zerstörer, brach aus dem Herzen der Welt hervor und riss beim Kataklysmus Land und Meer entzwei. Zwischen Allianz und Horde loderte ein Hass, der vier große Kriege entfachte. Seit dem letzten schweigen die Waffen. Doch Schweigen ist nicht Frieden."],
   ["Und heute?","Die Banner wehen, die Grenzen sind gezogen, doch nirgends ist es still. In vergessenen Ruinen warten Geheimnisse, die ganze Reiche stürzen könnten. In den Wildnissen lauern Bestien, die keinem König und keinem Kriegshäuptling dienen. Azeroth wird immer Soldaten brauchen. Was es jetzt braucht, sind Helden."]
  ],
  overview:[
   ["Die Welt","Azeroth. Eine Welt, geformt von den Titanen und gezeichnet von zehntausend Jahren Krieg. Kalimdor im Westen, die Östlichen Königreiche im Osten und das gefrorene Nordend im Norden sind Bruchstücke eines einst geeinten Landes, zerrissen, als die Welt selbst zerbrach. Jenseits des tosenden Mahlstroms erheben sich Inseln aus dem Nebel: Pandaria, die Dracheninseln und andere, deren Namen kaum jemand kennt."],
   ["Zwei Banner","Aus der Asche unzähliger Schlachten erhoben sich zwei Bündnisse. Seite an Seite trotzten sie der Brennenden Legion und den Heerscharen des Lichkönigs. Und doch kreuzten sie die Klingen in vier großen Kriegen, bis die Erde getränkt war vom Blut beider Seiten. Nun ruhen die Waffen, vorerst. Der Waffenstillstand ist ein dünner Faden, gespannt über einem Abgrund."],
   ["Jenseits der Banner","Nicht jeder beugt das Knie vor einem Banner. In mondbeschienenen Hainen wachen Druiden über das Gleichgewicht der Natur. Schamanen lauschen dem Flüstern der Elemente, Magier hüten in ihren Türmen das Wissen der Zeitalter, und gerissene Goblins machen Geschäfte mit jedem, der zahlt. Selbst manche Völker, wie die Pandaren oder die Dracthyr, haben Söhne und Töchter in beiden Lagern."]
  ],
  factions:{
   alli:{name:"Die Allianz",tag:"Tradition · Gerechtigkeit · Pflicht",
     text:"Unter dem Löwenbanner von Sturmwind vereinen sich Königreiche, deren Geschichte bis in die Tage des alten Arathor zurückreicht. Ihre Paladine tragen das Heilige Licht in die finstersten Winkel der Welt. Ihre Schmiede und Tüftler ringen dem Fels der Berge Wunder ab, und die Hüter der uralten Wälder wachen, seit der Mond zum ersten Mal über Kalimdor aufging. Die Allianz steht für Ordnung, für Gerechtigkeit und für jene, die sich nicht selbst schützen können. Der König von Sturmwind führt ihre Heere, doch jedes Volk folgt dem Ruf aus freien Stücken.",
     peoples:"Menschen, Zwerge, Gnome, Nachtelfen, Draenei, Worgen und weitere",
     lands:"Sturmwind und Eisenschmiede in den Östlichen Königreichen, der Norden Kalimdors, die Azurmythosinseln",
     feel:"Ritterlichkeit und Glaube, steinerne Hallen voller Geschichte, ein Schwur gegenüber Krone und Gemeinschaft"},
   horde:{name:"Die Horde",tag:"Einigkeit · Freiheit · Hoffnung",
     text:"Sie kamen als Verstoßene, als Heimatlose, als jene, die die Welt lieber vernichtet gesehen hätte. Orcs, die die Ketten ihrer dämonischen Knechtschaft sprengten. Tauren, die mit der Erdmutter sprechen. Trolle mit uralten Göttern im Blut, und Untote, die sich ihren freien Willen zurückerkämpften. Gemeinsam schmiedeten sie etwas, das stärker ist als jeder Einzelne. Ihre Krieger kennen Ehre und Stärke, ihre Schamanen das Flüstern der Ahnen. Einst führte sie ein Kriegshäuptling, heute spricht ein Rat für ihre Völker. Wer an ihrer Seite blutet, ist Familie.",
     peoples:"Orcs, Tauren, Trolle, Verlassene, Blutelfen, Goblins und weitere",
     lands:"Durotar mit Orgrimmar, die Ebenen von Mulgore, Quel'Thalas und Tirisfal",
     feel:"Lagerfeuer und Kriegstrommeln, Ahnengeister im Wind, eine Familie aus Ausgestoßenen"}
  },
  choice:["Die Wahl","Dein Banner bestimmt, welche Sprache dir in die Wiege gelegt wurde, Gemeinsprache oder Orcisch, wessen Hallen dir offenstehen und wer dir mit Misstrauen begegnet. Welche Völker unter welchem Banner stehen, erfährst du nach deiner Entscheidung. Ob ihr als Gefährten Seite an Seite reitet, beschließt ihr gemeinsam in der Session 0. Noch ist nichts in Stein gemeißelt."],
  horde:{label:"Für die Horde",cta:"Wer wirst du sein, Fremder?",kicker:"Am Feuer der Ältesten",greet:"Lok'tar, Fremder. Tritt näher ans Feuer.",
    lead:"Die Ältesten erzählen von einer Welt, die uns nichts geschenkt hat und die wir dennoch Heimat nennen. Hör gut zu, und vergiss es nicht.",
    close:"Die Horde fragt nicht, woher du kommst. Sie fragt, ob du noch stehst, wenn die Trommeln schlagen. Wer an unserer Seite blutet, ist Familie. Für die Horde!"},
  alli:{label:"Für die Allianz",cta:"Wer wirst du sein, Reisender?",kicker:"Aus den Archiven der Chronisten",greet:"Willkommen, Reisender. Tretet ein.",
    lead:"Generationen von Chronisten haben in diesen Hallen niedergeschrieben, was Azeroth ausmacht. Lest, und erinnert Euch.",
    close:"Die Allianz ist ein Schwur vieler Völker: die Schwachen zu schützen, das Erbe der Väter zu ehren und standzuhalten, wenn die Dunkelheit kommt. Für die Allianz!"}
};
