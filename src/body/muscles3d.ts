// Создано скриптом из human-muscle-rig.json (© Robin Neubauer, CC BY 4.0, по BodyParts3D © DBCLS, CC BY 4.0).
// Все мышцы и сухожилия модели по отдельности: 111.
/** ключ → [название, часть 2D-фигуры (для подсчёта подходов и подсветки)] */
export const MUSCLES_3D: Record<string, [string, string]> = {
 "rectus_abdominis": [
  "Прямая мышца живота (пресс)",
  "abs"
 ],
 "external_oblique": [
  "Наружная косая мышца живота",
  "obliques"
 ],
 "internal_oblique": [
  "Внутренняя косая мышца живота",
  "obliques"
 ],
 "transversus_abdominis": [
  "Поперечная мышца живота",
  "abs"
 ],
 "quadratus_lumborum": [
  "Квадратная мышца поясницы",
  "lower_back"
 ],
 "latissimus_dorsi": [
  "Широчайшая мышца спины",
  "upper_back"
 ],
 "serratus_anterior": [
  "Передняя зубчатая мышца",
  "obliques"
 ],
 "pectoralis_major_clavicular": [
  "Большая грудная, ключичная (верхняя) часть",
  "chest"
 ],
 "pectoralis_major_sternocostal": [
  "Большая грудная, средняя часть",
  "chest"
 ],
 "pectoralis_major_abdominal": [
  "Большая грудная, нижняя часть",
  "chest"
 ],
 "pectoralis_minor": [
  "Малая грудная мышца",
  "chest"
 ],
 "trapezius_middle": [
  "Трапеция, средняя часть",
  "trapezius"
 ],
 "trapezius_lower": [
  "Трапеция, нижняя часть",
  "trapezius"
 ],
 "rhomboids": [
  "Ромбовидные мышцы",
  "trapezius"
 ],
 "teres_major": [
  "Большая круглая мышца",
  "teres"
 ],
 "erector_spinae": [
  "Разгибатель позвоночника",
  "lower_back"
 ],
 "deep_spinal_muscles": [
  "Многораздельные мышцы спины",
  "lower_back"
 ],
 "serratus_posterior_inferior": [
  "Задняя нижняя зубчатая мышца",
  "lower_back"
 ],
 "intercostals": [
  "Межрёберные мышцы",
  "obliques"
 ],
 "sternocleidomastoid": [
  "Грудино-ключично-сосцевидная мышца",
  "neck"
 ],
 "scalenes": [
  "Лестничные мышцы шеи",
  "neck"
 ],
 "levator_scapulae": [
  "Мышца, поднимающая лопатку",
  "neck"
 ],
 "splenius": [
  "Ременная мышца",
  "neck"
 ],
 "semispinalis_capitis": [
  "Полуостистая мышца головы",
  "neck"
 ],
 "infrahyoid_muscles": [
  "Подподъязычные мышцы шеи",
  "neck"
 ],
 "trapezius_upper": [
  "Трапеция, верхняя часть",
  "trapezius"
 ],
 "deltoid_anterior": [
  "Передняя дельта",
  "front_deltoids"
 ],
 "deltoid_lateral": [
  "Средняя дельта",
  "front_deltoids"
 ],
 "deltoid_posterior": [
  "Задняя дельта",
  "back_deltoids"
 ],
 "supraspinatus": [
  "Надостная мышца",
  "teres"
 ],
 "infraspinatus": [
  "Подостная мышца",
  "teres"
 ],
 "teres_minor": [
  "Малая круглая мышца",
  "teres"
 ],
 "subscapularis": [
  "Подлопаточная мышца",
  "teres"
 ],
 "biceps_brachii_long": [
  "Бицепс, длинная головка",
  "biceps"
 ],
 "biceps_brachii_short": [
  "Бицепс, короткая головка",
  "biceps"
 ],
 "coracobrachialis": [
  "Клювовидно-плечевая мышца",
  "biceps"
 ],
 "brachialis": [
  "Плечевая мышца (брахиалис)",
  "brachialis"
 ],
 "triceps_long": [
  "Трицепс, длинная головка",
  "triceps"
 ],
 "triceps_lateral": [
  "Трицепс, латеральная головка",
  "triceps"
 ],
 "triceps_medial": [
  "Трицепс, медиальная головка",
  "triceps"
 ],
 "anconeus": [
  "Локтевая мышца",
  "triceps"
 ],
 "brachioradialis": [
  "Плечелучевая мышца",
  "forearm"
 ],
 "pronator_teres": [
  "Круглый пронатор",
  "forearm"
 ],
 "flexor_carpi_radialis": [
  "Лучевой сгибатель запястья",
  "forearm"
 ],
 "palmaris_longus": [
  "Длинная ладонная мышца",
  "forearm"
 ],
 "flexor_carpi_ulnaris": [
  "Локтевой сгибатель запястья",
  "forearm"
 ],
 "flexor_digitorum_superficialis": [
  "Поверхностный сгибатель пальцев",
  "forearm"
 ],
 "flexor_digitorum_profundus": [
  "Глубокий сгибатель пальцев",
  "forearm"
 ],
 "flexor_pollicis_longus": [
  "Длинный сгибатель большого пальца",
  "forearm"
 ],
 "pronator_quadratus": [
  "Квадратный пронатор",
  "forearm"
 ],
 "extensor_carpi_radialis_longus": [
  "Длинный лучевой разгибатель запястья",
  "forearm"
 ],
 "extensor_carpi_radialis_brevis": [
  "Короткий лучевой разгибатель запястья",
  "forearm"
 ],
 "extensor_digitorum": [
  "Разгибатель пальцев",
  "forearm"
 ],
 "extensor_carpi_ulnaris": [
  "Локтевой разгибатель запястья",
  "forearm"
 ],
 "supinator": [
  "Супинатор",
  "forearm"
 ],
 "thumb_extensors": [
  "Мышцы большого пальца (отводящая и разгибатели)",
  "forearm"
 ],
 "gluteus_maximus": [
  "Большая ягодичная мышца",
  "gluteal"
 ],
 "gluteus_medius": [
  "Средняя ягодичная мышца",
  "gluteal"
 ],
 "gluteus_minimus": [
  "Малая ягодичная мышца",
  "gluteal"
 ],
 "tensor_fasciae_latae": [
  "Напрягатель широкой фасции",
  "gluteal"
 ],
 "piriformis": [
  "Грушевидная мышца",
  "gluteal"
 ],
 "deep_hip_rotators": [
  "Глубокие вращатели бедра",
  "gluteal"
 ],
 "iliacus": [
  "Подвздошная мышца",
  "quadriceps"
 ],
 "psoas_major": [
  "Большая поясничная мышца",
  "quadriceps"
 ],
 "sartorius": [
  "Портняжная мышца",
  "quadriceps"
 ],
 "rectus_femoris": [
  "Прямая мышца бедра",
  "quadriceps"
 ],
 "vastus_lateralis": [
  "Латеральная широкая мышца бедра",
  "quadriceps"
 ],
 "vastus_medialis": [
  "Медиальная широкая мышца бедра («капля»)",
  "quadriceps"
 ],
 "vastus_intermedius": [
  "Промежуточная широкая мышца бедра",
  "quadriceps"
 ],
 "adductor_longus": [
  "Длинная приводящая мышца",
  "abductors"
 ],
 "adductor_brevis": [
  "Короткая приводящая мышца",
  "abductors"
 ],
 "adductor_magnus": [
  "Большая приводящая мышца",
  "abductors"
 ],
 "gracilis": [
  "Тонкая мышца бедра",
  "abductors"
 ],
 "pectineus": [
  "Гребенчатая мышца",
  "abductors"
 ],
 "biceps_femoris_long": [
  "Бицепс бедра, длинная головка",
  "hamstring"
 ],
 "biceps_femoris_short": [
  "Бицепс бедра, короткая головка",
  "hamstring"
 ],
 "semitendinosus": [
  "Полусухожильная мышца",
  "hamstring"
 ],
 "semimembranosus": [
  "Полуперепончатая мышца",
  "hamstring"
 ],
 "gastrocnemius_medial": [
  "Икроножная, внутренняя головка",
  "calves"
 ],
 "gastrocnemius_lateral": [
  "Икроножная, наружная головка",
  "calves"
 ],
 "soleus": [
  "Камбаловидная мышца",
  "soleus"
 ],
 "popliteus": [
  "Подколенная мышца",
  "soleus"
 ],
 "tibialis_posterior": [
  "Задняя большеберцовая мышца",
  "soleus"
 ],
 "flexor_digitorum_longus": [
  "Длинный сгибатель пальцев стопы",
  "soleus"
 ],
 "flexor_hallucis_longus": [
  "Длинный сгибатель большого пальца стопы",
  "soleus"
 ],
 "tibialis_anterior": [
  "Передняя большеберцовая мышца",
  "calves"
 ],
 "extensor_digitorum_longus": [
  "Длинный разгибатель пальцев стопы",
  "calves"
 ],
 "extensor_hallucis_longus": [
  "Длинный разгибатель большого пальца стопы",
  "calves"
 ],
 "fibularis_longus": [
  "Длинная малоберцовая мышца",
  "calves"
 ],
 "fibularis_brevis": [
  "Короткая малоберцовая мышца",
  "calves"
 ],
 "pelvic_floor": [
  "Мышцы тазового дна",
  "abs"
 ],
 "thenar_muscles": [
  "Мышцы возвышения большого пальца",
  "forearm"
 ],
 "adductor_pollicis": [
  "Приводящая мышца большого пальца",
  "forearm"
 ],
 "hypothenar_muscles": [
  "Мышцы возвышения мизинца",
  "forearm"
 ],
 "interossei_hand": [
  "Межкостные мышцы кисти",
  "forearm"
 ],
 "lumbricals_hand": [
  "Червеобразные мышцы кисти",
  "forearm"
 ],
 "abductor_hallucis": [
  "Отводящая мышца большого пальца стопы",
  "calves"
 ],
 "flexor_digitorum_brevis": [
  "Короткий сгибатель пальцев стопы",
  "calves"
 ],
 "little_toe_muscles": [
  "Мышцы мизинца стопы",
  "calves"
 ],
 "flexor_hallucis_brevis": [
  "Короткий сгибатель большого пальца стопы",
  "calves"
 ],
 "adductor_hallucis": [
  "Приводящая мышца большого пальца стопы",
  "calves"
 ],
 "extensor_hallucis_brevis": [
  "Короткий разгибатель большого пальца стопы",
  "calves"
 ],
 "interossei_foot": [
  "Межкостные и червеобразные мышцы стопы",
  "calves"
 ],
 "linea_alba": [
  "Белая линия живота",
  "abs"
 ],
 "thoracolumbar_fascia": [
  "Пояснично-грудная фасция",
  "lower_back"
 ],
 "iliotibial_tract": [
  "Подвздошно-большеберцовый тракт",
  "gluteal"
 ],
 "calcaneal_tendon": [
  "Ахиллово сухожилие",
  "soleus"
 ],
 "patellar_ligament": [
  "Связка надколенника",
  "quadriceps"
 ],
 "larynx": [
  "Гортань и трахея",
  "neck"
 ],
 "flexor_retinaculum": [
  "Удерживатель сгибателей запястья",
  "forearm"
 ],
 "long_plantar_ligament": [
  "Длинная подошвенная связка",
  "calves"
 ]
};
/** клетка палитры → ключ мышцы */
export const CELL_MUSCLE: Record<number, string> = {"128":"rectus_abdominis","129":"rectus_abdominis","130":"external_oblique","131":"external_oblique","132":"internal_oblique","133":"internal_oblique","134":"transversus_abdominis","135":"transversus_abdominis","136":"quadratus_lumborum","137":"quadratus_lumborum","138":"latissimus_dorsi","139":"latissimus_dorsi","140":"serratus_anterior","141":"serratus_anterior","142":"pectoralis_major_clavicular","143":"pectoralis_major_clavicular","144":"pectoralis_major_sternocostal","145":"pectoralis_major_sternocostal","146":"pectoralis_major_abdominal","147":"pectoralis_major_abdominal","148":"pectoralis_minor","149":"pectoralis_minor","150":"trapezius_middle","151":"trapezius_middle","152":"trapezius_lower","153":"trapezius_lower","154":"rhomboids","155":"rhomboids","156":"teres_major","157":"teres_major","158":"erector_spinae","159":"erector_spinae","160":"deep_spinal_muscles","161":"deep_spinal_muscles","162":"serratus_posterior_inferior","163":"serratus_posterior_inferior","164":"intercostals","165":"intercostals","166":"sternocleidomastoid","167":"sternocleidomastoid","168":"scalenes","169":"scalenes","170":"levator_scapulae","171":"levator_scapulae","172":"splenius","173":"splenius","174":"semispinalis_capitis","175":"semispinalis_capitis","176":"infrahyoid_muscles","177":"infrahyoid_muscles","178":"trapezius_upper","179":"trapezius_upper","180":"deltoid_anterior","181":"deltoid_anterior","182":"deltoid_lateral","183":"deltoid_lateral","184":"deltoid_posterior","185":"deltoid_posterior","186":"supraspinatus","187":"supraspinatus","188":"infraspinatus","189":"infraspinatus","190":"teres_minor","191":"teres_minor","192":"subscapularis","193":"subscapularis","194":"biceps_brachii_long","195":"biceps_brachii_long","196":"biceps_brachii_short","197":"biceps_brachii_short","198":"coracobrachialis","199":"coracobrachialis","200":"brachialis","201":"brachialis","202":"triceps_long","203":"triceps_long","204":"triceps_lateral","205":"triceps_lateral","206":"triceps_medial","207":"triceps_medial","208":"anconeus","209":"anconeus","210":"brachioradialis","211":"brachioradialis","212":"pronator_teres","213":"pronator_teres","214":"flexor_carpi_radialis","215":"flexor_carpi_radialis","216":"palmaris_longus","217":"palmaris_longus","218":"flexor_carpi_ulnaris","219":"flexor_carpi_ulnaris","220":"flexor_digitorum_superficialis","221":"flexor_digitorum_superficialis","222":"flexor_digitorum_profundus","223":"flexor_digitorum_profundus","224":"flexor_pollicis_longus","225":"flexor_pollicis_longus","226":"pronator_quadratus","227":"pronator_quadratus","228":"extensor_carpi_radialis_longus","229":"extensor_carpi_radialis_longus","230":"extensor_carpi_radialis_brevis","231":"extensor_carpi_radialis_brevis","232":"extensor_digitorum","233":"extensor_digitorum","234":"extensor_carpi_ulnaris","235":"extensor_carpi_ulnaris","236":"supinator","237":"supinator","238":"thumb_extensors","239":"thumb_extensors","240":"gluteus_maximus","241":"gluteus_maximus","242":"gluteus_medius","243":"gluteus_medius","244":"gluteus_minimus","245":"gluteus_minimus","246":"tensor_fasciae_latae","247":"tensor_fasciae_latae","248":"piriformis","249":"piriformis","250":"deep_hip_rotators","251":"deep_hip_rotators","252":"iliacus","253":"iliacus","254":"psoas_major","255":"psoas_major","256":"sartorius","257":"sartorius","258":"rectus_femoris","259":"rectus_femoris","260":"vastus_lateralis","261":"vastus_lateralis","262":"vastus_medialis","263":"vastus_medialis","264":"vastus_intermedius","265":"vastus_intermedius","266":"adductor_longus","267":"adductor_longus","268":"adductor_brevis","269":"adductor_brevis","270":"adductor_magnus","271":"adductor_magnus","272":"gracilis","273":"gracilis","274":"pectineus","275":"pectineus","276":"biceps_femoris_long","277":"biceps_femoris_long","278":"biceps_femoris_short","279":"biceps_femoris_short","280":"semitendinosus","281":"semitendinosus","282":"semimembranosus","283":"semimembranosus","284":"gastrocnemius_medial","285":"gastrocnemius_medial","286":"gastrocnemius_lateral","287":"gastrocnemius_lateral","288":"soleus","289":"soleus","290":"popliteus","291":"popliteus","292":"tibialis_posterior","293":"tibialis_posterior","294":"flexor_digitorum_longus","295":"flexor_digitorum_longus","296":"flexor_hallucis_longus","297":"flexor_hallucis_longus","298":"tibialis_anterior","299":"tibialis_anterior","300":"extensor_digitorum_longus","301":"extensor_digitorum_longus","302":"extensor_hallucis_longus","303":"extensor_hallucis_longus","304":"fibularis_longus","305":"fibularis_longus","306":"fibularis_brevis","307":"fibularis_brevis","308":"pelvic_floor","309":"pelvic_floor","310":"thenar_muscles","311":"thenar_muscles","312":"adductor_pollicis","313":"adductor_pollicis","314":"hypothenar_muscles","315":"hypothenar_muscles","316":"interossei_hand","317":"interossei_hand","318":"lumbricals_hand","319":"lumbricals_hand","320":"abductor_hallucis","321":"abductor_hallucis","322":"flexor_digitorum_brevis","323":"flexor_digitorum_brevis","324":"little_toe_muscles","325":"little_toe_muscles","326":"flexor_hallucis_brevis","327":"flexor_hallucis_brevis","328":"adductor_hallucis","329":"adductor_hallucis","330":"extensor_hallucis_brevis","331":"extensor_hallucis_brevis","332":"interossei_foot","333":"interossei_foot","334":"external_oblique","335":"external_oblique","336":"sartorius","337":"sartorius","340":"rectus_femoris","341":"rectus_femoris","342":"vastus_lateralis","343":"vastus_lateralis","344":"vastus_medialis","345":"vastus_medialis","346":"gluteus_medius","347":"gluteus_medius","348":"gluteus_maximus","349":"gluteus_maximus","350":"gluteus_maximus","351":"gluteus_maximus","352":"adductor_longus","353":"adductor_longus","354":"pectineus","355":"pectineus","356":"trapezius_middle","357":"trapezius_middle","360":"trapezius_middle","361":"trapezius_middle","362":"trapezius_lower","363":"trapezius_lower","364":"pectoralis_major_sternocostal","365":"pectoralis_major_sternocostal","366":"pectoralis_major_clavicular","367":"pectoralis_major_clavicular","368":"external_oblique","369":"external_oblique","370":"trapezius_upper","371":"trapezius_upper","372":"latissimus_dorsi","373":"latissimus_dorsi","374":"trapezius_lower","375":"trapezius_lower","376":"trapezius_upper","377":"trapezius_upper","378":"external_oblique","379":"external_oblique","380":"trapezius_lower","381":"trapezius_lower","382":"trapezius_upper","383":"trapezius_upper","384":"linea_alba","385":"thoracolumbar_fascia","386":"thoracolumbar_fascia","387":"iliotibial_tract","388":"iliotibial_tract","389":"calcaneal_tendon","390":"calcaneal_tendon","391":"patellar_ligament","392":"patellar_ligament","393":"larynx","394":"flexor_retinaculum","395":"flexor_retinaculum","396":"long_plantar_ligament","397":"long_plantar_ligament","402":"thoracolumbar_fascia","403":"thoracolumbar_fascia"};
/** клетка палитры → не мышца: кость, голова, кисть, колено, стопа */
export const CELL_OTHER: Record<number, string> = {"0":"bone","1":"bone","2":"bone","3":"bone","4":"bone","5":"bone","6":"bone","7":"bone","8":"bone","9":"bone","10":"bone","11":"bone","12":"bone","13":"bone","14":"bone","15":"bone","16":"bone","17":"bone","18":"bone","19":"bone","20":"bone","21":"bone","22":"bone","23":"bone","24":"hand","25":"hand","26":"bone","27":"bone","28":"knee","29":"knee","30":"bone","31":"bone","32":"bone","33":"bone","34":"foot","35":"foot","480":"head","485":"hand","486":"hand","487":"foot","488":"foot"};
export const PALETTE = {"cells":512,"cellPixels":4,"rows":8,"width":2048,"height":8,"shadeMin":0.42,"isolateShadeMin":0.72,"uv":"glTF: u = (cell + 0.5) / cells, v = (0.5 + shade * (rows - 1)) / rows; USD: v flipped (1 - v)"};
