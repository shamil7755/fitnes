// Создано скриптом из human-muscle-rig.json (© Robin Neubauer, CC BY 4.0, по BodyParts3D).
// 3D-фигура: 46 крупных мышц; мелкие присоединены к соседним.
/** ключ → [название, часть 2D-фигуры (для подсчёта подходов и подсветки)] */
export const MUSCLES_3D: Record<string, [string, string]> = {
 "pec_upper": [
  "Грудная, верхняя (ключичная) часть",
  "chest"
 ],
 "pec_mid": [
  "Грудная, средняя часть",
  "chest"
 ],
 "pec_low": [
  "Грудная, нижняя часть",
  "chest"
 ],
 "delt_front": [
  "Передняя дельта",
  "front_deltoids"
 ],
 "delt_mid": [
  "Средняя дельта",
  "front_deltoids"
 ],
 "delt_rear": [
  "Задняя дельта",
  "back_deltoids"
 ],
 "biceps_long": [
  "Бицепс, длинная головка",
  "biceps"
 ],
 "biceps_short": [
  "Бицепс, короткая головка",
  "biceps"
 ],
 "brachialis": [
  "Плечевая мышца (брахиалис)",
  "brachialis"
 ],
 "tri_long": [
  "Трицепс, длинная головка",
  "triceps"
 ],
 "tri_lat": [
  "Трицепс, латеральная головка",
  "triceps"
 ],
 "tri_med": [
  "Трицепс, медиальная головка",
  "triceps"
 ],
 "brachioradialis": [
  "Плечелучевая мышца",
  "forearm"
 ],
 "forearm_flex": [
  "Сгибатели запястья и пальцев",
  "forearm"
 ],
 "forearm_ext": [
  "Разгибатели запястья и пальцев",
  "forearm"
 ],
 "scm": [
  "Грудино-ключично-сосцевидная мышца",
  "neck"
 ],
 "neck": [
  "Мышцы шеи",
  "neck"
 ],
 "trap_upper": [
  "Трапеция, верхняя часть",
  "trapezius"
 ],
 "trap_mid": [
  "Трапеция, средняя часть",
  "trapezius"
 ],
 "trap_low": [
  "Трапеция, нижняя часть",
  "trapezius"
 ],
 "rhomboids": [
  "Ромбовидные мышцы",
  "trapezius"
 ],
 "lats": [
  "Широчайшая мышца спины",
  "upper_back"
 ],
 "teres_major": [
  "Большая круглая мышца",
  "teres"
 ],
 "infraspinatus": [
  "Подостная и малая круглая",
  "teres"
 ],
 "serratus": [
  "Передняя зубчатая мышца",
  "obliques"
 ],
 "abs": [
  "Прямая мышца живота (пресс)",
  "abs"
 ],
 "obliques": [
  "Косые мышцы живота",
  "obliques"
 ],
 "erector": [
  "Разгибатели спины",
  "lower_back"
 ],
 "glute_max": [
  "Большая ягодичная мышца",
  "gluteal"
 ],
 "glute_med": [
  "Средняя ягодичная мышца",
  "gluteal"
 ],
 "tfl": [
  "Напрягатель широкой фасции и ИТ-тракт",
  "gluteal"
 ],
 "rectus_femoris": [
  "Прямая мышца бедра",
  "quadriceps"
 ],
 "vastus_lat": [
  "Квадрицепс, наружная широкая",
  "quadriceps"
 ],
 "vastus_med": [
  "Квадрицепс, внутренняя широкая («капля»)",
  "quadriceps"
 ],
 "sartorius": [
  "Портняжная мышца",
  "quadriceps"
 ],
 "add_magnus": [
  "Большая приводящая мышца",
  "abductors"
 ],
 "add_long": [
  "Длинная и короткая приводящие",
  "abductors"
 ],
 "gracilis": [
  "Тонкая мышца бедра",
  "abductors"
 ],
 "biceps_femoris": [
  "Двуглавая мышца бедра",
  "hamstring"
 ],
 "semitend": [
  "Полусухожильная мышца",
  "hamstring"
 ],
 "semimem": [
  "Полуперепончатая мышца",
  "hamstring"
 ],
 "gastro_med": [
  "Икроножная, внутренняя головка",
  "calves"
 ],
 "gastro_lat": [
  "Икроножная, наружная головка",
  "calves"
 ],
 "soleus": [
  "Камбаловидная мышца",
  "soleus"
 ],
 "tibialis": [
  "Передняя большеберцовая мышца",
  "calves"
 ],
 "peroneals": [
  "Малоберцовые мышцы",
  "calves"
 ]
};
/** клетка палитры → ключ мышцы */
export const CELL_MUSCLE: Record<number, string> = {"128":"abs","129":"abs","130":"obliques","131":"obliques","132":"obliques","133":"obliques","134":"abs","135":"abs","136":"erector","137":"erector","138":"lats","139":"lats","140":"serratus","141":"serratus","142":"pec_upper","143":"pec_upper","144":"pec_mid","145":"pec_mid","146":"pec_low","147":"pec_low","148":"pec_mid","149":"pec_mid","150":"trap_mid","151":"trap_mid","152":"trap_low","153":"trap_low","154":"rhomboids","155":"rhomboids","156":"teres_major","157":"teres_major","158":"erector","159":"erector","160":"erector","161":"erector","162":"erector","163":"erector","164":"serratus","165":"serratus","166":"scm","167":"scm","168":"neck","169":"neck","170":"neck","171":"neck","172":"neck","173":"neck","174":"neck","175":"neck","176":"neck","177":"neck","178":"trap_upper","179":"trap_upper","180":"delt_front","181":"delt_front","182":"delt_mid","183":"delt_mid","184":"delt_rear","185":"delt_rear","186":"delt_mid","187":"delt_mid","188":"infraspinatus","189":"infraspinatus","190":"infraspinatus","191":"infraspinatus","192":"infraspinatus","193":"infraspinatus","194":"biceps_long","195":"biceps_long","196":"biceps_short","197":"biceps_short","198":"biceps_short","199":"biceps_short","200":"brachialis","201":"brachialis","202":"tri_long","203":"tri_long","204":"tri_lat","205":"tri_lat","206":"tri_med","207":"tri_med","208":"tri_med","209":"tri_med","210":"brachioradialis","211":"brachioradialis","212":"forearm_flex","213":"forearm_flex","214":"forearm_flex","215":"forearm_flex","216":"forearm_flex","217":"forearm_flex","218":"forearm_flex","219":"forearm_flex","220":"forearm_flex","221":"forearm_flex","222":"forearm_flex","223":"forearm_flex","224":"forearm_flex","225":"forearm_flex","226":"forearm_flex","227":"forearm_flex","228":"forearm_ext","229":"forearm_ext","230":"forearm_ext","231":"forearm_ext","232":"forearm_ext","233":"forearm_ext","234":"forearm_ext","235":"forearm_ext","236":"brachioradialis","237":"brachioradialis","238":"forearm_ext","239":"forearm_ext","240":"glute_max","241":"glute_max","242":"glute_med","243":"glute_med","244":"glute_med","245":"glute_med","246":"tfl","247":"tfl","248":"glute_med","249":"glute_med","250":"glute_med","251":"glute_med","252":"rectus_femoris","253":"rectus_femoris","254":"rectus_femoris","255":"rectus_femoris","256":"sartorius","257":"sartorius","258":"rectus_femoris","259":"rectus_femoris","260":"vastus_lat","261":"vastus_lat","262":"vastus_med","263":"vastus_med","264":"vastus_lat","265":"vastus_lat","266":"add_long","267":"add_long","268":"add_long","269":"add_long","270":"add_magnus","271":"add_magnus","272":"gracilis","273":"gracilis","274":"add_long","275":"add_long","276":"biceps_femoris","277":"biceps_femoris","278":"biceps_femoris","279":"biceps_femoris","280":"semitend","281":"semitend","282":"semimem","283":"semimem","284":"gastro_med","285":"gastro_med","286":"gastro_lat","287":"gastro_lat","288":"soleus","289":"soleus","290":"gastro_med","291":"gastro_med","292":"soleus","293":"soleus","294":"soleus","295":"soleus","296":"soleus","297":"soleus","298":"tibialis","299":"tibialis","300":"tibialis","301":"tibialis","302":"tibialis","303":"tibialis","304":"peroneals","305":"peroneals","306":"peroneals","307":"peroneals","308":"abs","309":"abs","334":"obliques","335":"obliques","336":"sartorius","337":"sartorius","340":"rectus_femoris","341":"rectus_femoris","342":"vastus_lat","343":"vastus_lat","344":"vastus_med","345":"vastus_med","346":"glute_med","347":"glute_med","348":"glute_max","349":"glute_max","350":"glute_max","351":"glute_max","352":"add_long","353":"add_long","354":"add_long","355":"add_long","356":"trap_mid","357":"trap_mid","360":"trap_mid","361":"trap_mid","362":"trap_low","363":"trap_low","364":"pec_mid","365":"pec_mid","366":"pec_upper","367":"pec_upper","368":"obliques","369":"obliques","370":"trap_upper","371":"trap_upper","372":"lats","373":"lats","374":"trap_low","375":"trap_low","376":"trap_upper","377":"trap_upper","378":"obliques","379":"obliques","380":"trap_low","381":"trap_low","382":"trap_upper","383":"trap_upper","384":"abs","385":"erector","386":"erector","387":"tfl","388":"tfl","389":"soleus","390":"soleus","391":"vastus_med","392":"vastus_med","393":"neck","394":"forearm_flex","395":"forearm_flex","402":"erector","403":"erector"};
/** клетка палитры → не мышца: голова, кисть, колено, стопа */
export const CELL_OTHER: Record<number, string> = {"0":"head","1":"head","2":"head","3":"head","4":"head","5":"head","6":"head","7":"head","8":"head","9":"head","10":"head","11":"head","12":"head","13":"head","14":"head","15":"head","16":"head","17":"head","18":"head","19":"head","20":"head","21":"head","22":"head","23":"head","24":"hand","25":"hand","26":"head","27":"head","28":"knee","29":"knee","30":"head","31":"head","32":"head","33":"head","34":"foot","35":"foot","480":"head","485":"hand","486":"hand","487":"foot","488":"foot"};
export const PALETTE = {"cells":512,"cellPixels":4,"rows":8,"width":2048,"height":8,"shadeMin":0.42,"isolateShadeMin":0.72,"uv":"glTF: u = (cell + 0.5) / cells, v = (0.5 + shade * (rows - 1)) / rows; USD: v flipped (1 - v)"};
