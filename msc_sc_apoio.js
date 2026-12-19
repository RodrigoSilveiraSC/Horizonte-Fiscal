/* ============================================================================
 * Observatório IBS · js/modulos/msc_sc_apoio.js
 * Módulo consolidado de apoio MSC/SC (unifica 6 micro-arquivos):
 *   1. msc_referencias.js        (window.HFReferenciasMSC)
 *   2. msc_complementos.js       (window.HFComplementosMSC, window.HFTributosNavegantes2022)
 *   3. previdencia_referencias.js (window.HFPrevidenciaControles)
 *   4. msc_consulta.js           (window.HFConsultaMSC)
 *   5. msc_conciliacao.js        (window.HFConciliacaoMSC)
 *   6. recursos_540.js           (window.HFRecursos540)
 * ============================================================================ */

/* --- [msc_referencias.js] --- */
window.HFReferenciasMSC = {"ritmo":[{"cod_ibge":4208203,"ano":2025,"mes_referencia":10,"receita":1567607663.82,"despesa":1387407724.99,"pessoal":574068599.72},{"cod_ibge":4208203,"ano":2025,"mes_referencia":11,"receita":1734730886.68,"despesa":1487964834.03,"pessoal":632899247.86},{"cod_ibge":4208203,"ano":2025,"mes_referencia":12,"receita":1911178615.77,"despesa":1629336301.35,"pessoal":722712645.54},{"cod_ibge":4208203,"ano":2026,"mes_referencia":10,"receita":1823985937.78,"despesa":1733359151.13,"pessoal":649358588.03}],"fundeb":[{"cod_ibge":4208203,"ano":2026,"ate":"2026-12-11","origem":"SIAFIC","movimentos":[[1,"1.540.1070","31900499",3941948],[1,"1.540.1070","31900899",33770],[1,"1.540.1070","31901101",1747184074],[1,"1.540.1070","31901142",1395360],[1,"1.540.1070","31901143",168562],[1,"1.540.1070","31901145",695476661],[1,"1.540.1070","31901699",161306],[1,"1.540.1070","31909401",3641495],[1,"1.540.7000","31901101",171438850],[1,"1.540.7000","31901143",158862],[1,"1.540.7000","31901145",62340928],[1,"1.540.7000","31901699",334832],[2,"1.540.1070","31900499",149582675],[2,"1.540.1070","31900899",33770],[2,"1.540.1070","31901101",2401638882],[2,"1.540.1070","31901142",1618688],[2,"1.540.1070","31901143",3751749],[2,"1.540.1070","31901145",99378268],[2,"1.540.1070","31901699",439925],[2,"1.540.1070","31909401",497957],[2,"1.540.7000","31900499",572235],[2,"1.540.7000","31901101",225538878],[2,"1.540.7000","31901143",674960],[2,"1.540.7000","31901145",6747364],[2,"1.540.7000","31901699",1231790],[3,"1.540.1070","31900499",133038487],[3,"1.540.1070","31901101",1744624755],[3,"1.540.1070","31901142",1673103],[3,"1.540.1070","31901143",1853662],[3,"1.540.1070","31901145",3589879],[3,"1.540.1070","31901699",439925],[3,"1.540.7000","31900499",635817],[3,"1.540.7000","31901101",138227197],[3,"1.540.7000","31901142",212812],[3,"1.540.7000","31901143",36660],[3,"1.540.7000","31901145",97759],[3,"1.540.7000","31901699",1319775],[3,"2.540.1070","31900499",116510459],[3,"2.540.1070","31900899",39623],[3,"2.540.1070","31901101",729622712],[3,"2.540.1070","31901143",2274599],[3,"2.540.1070","31901145",7900935],[3,"2.540.7000","31900499",123916],[3,"2.540.7000","31901101",93899949],[3,"2.540.7000","31901143",321956],[3,"2.540.7000","31901145",1122280],[3,"2.540.7000","31901699",513246],[4,"1.540.1070","31900499",215695662],[4,"1.540.1070","31900899",47278],[4,"1.540.1070","31901101",2124552252],[4,"1.540.1070","31901142",485262],[4,"1.540.1070","31901143",6464662],[4,"1.540.1070","31901145",9719973],[4,"1.540.1070","31901699",439925],[4,"1.540.1070","31909401",298717],[4,"1.540.7000","31901101",851644],[4,"1.540.7000","31901143",514430],[4,"1.540.7000","31901145",1071198],[4,"2.540.1070","31901101",343374606],[4,"2.540.7000","31900499",78554540],[4,"2.540.7000","31901101",241795185],[4,"2.540.7000","31901145",66058],[4,"2.540.7000","31901699",2272946],[5,"1.540.1070","31900499",319698513],[5,"1.540.1070","31900899",56284],[5,"1.540.1070","31901101",2622053380],[5,"1.540.1070","31901142",1011236],[5,"1.540.1070","31901143",8025056],[5,"1.540.1070","31901145",15816575],[5,"1.540.1070","31901699",306159],[5,"1.540.7000","31900499",797546],[5,"1.540.7000","31901101",240960459],[5,"1.540.7000","31901143",229619],[5,"1.540.7000","31901145",51025],[5,"1.540.7000","31901699",2056366],[6,"1.540.1070","31900499",301261917],[6,"1.540.1070","31900899",54032],[6,"1.540.1070","31901101",1911051724],[6,"1.540.1070","31901143",1394226828],[6,"1.540.1070","31901145",14734256],[6,"1.540.1070","31909401",186013],[6,"1.540.7000","31900499",797546],[6,"1.540.7000","31901101",244449741],[6,"1.540.7000","31901142",68958],[6,"1.540.7000","31901143",118701905],[6,"1.540.7000","31901145",1050156],[6,"1.540.7000","31901644",29730],[6,"1.540.7000","31901699",1423637],[7,"1.540.1070","31900499",603292729],[7,"1.540.1070","31900899",54032],[7,"1.540.1070","31901101",1626874372],[7,"1.540.1070","31901142",319899],[7,"1.540.1070","31901143",4136692],[7,"1.540.1070","31901145",14623963],[7,"1.540.7000","31900499",770783],[7,"1.540.7000","31901101",246983384],[7,"1.540.7000","31901142",1105376],[7,"1.540.7000","31901143",66566],[7,"1.540.7000","31901145",425107],[7,"1.540.7000","31901699",1347097],[8,"1.540.1070","31900499",298515776],[8,"1.540.1070","31900899",47278],[8,"1.540.1070","31901101",2349004156],[8,"1.540.1070","31901142",128116],[8,"1.540.1070","31901143",1316500],[8,"1.540.1070","31901144",309732],[8,"1.540.1070","31901145",19600657],[8,"1.540.1070","31909401",1362754],[8,"1.540.7000","31900499",353989],[8,"1.540.7000","31901101",247771886],[8,"1.540.7000","31901143",274316],[8,"1.540.7000","31901144",959783],[8,"1.540.7000","31901145",2123116],[8,"1.540.7000","31901699",1387918],[9,"1.540.1070","31900499",333360431],[9,"1.540.1070","31900899",47278],[9,"1.540.1070","31901101",2207745457],[9,"1.540.1070","31901142",1291855],[9,"1.540.1070","31901143",2010685],[9,"1.540.1070","31901145",12694364],[9,"1.540.7000","31901101",283599631],[9,"1.540.7000","31901143",132239],[9,"1.540.7000","31901145",1166355],[9,"1.540.7000","31901699",1913490],[10,"1.540.1070","31900499",244311734],[10,"1.540.1070","31900899",47278],[10,"1.540.1070","31901101",2430684530],[10,"1.540.1070","31901143",4930500],[10,"1.540.1070","31901144",728039],[10,"1.540.1070","31901145",14029688],[10,"1.540.7000","31901101",245887509],[10,"1.540.7000","31901143",71435],[10,"1.540.7000","31901699",1477214],[11,"1.540.1070","31900499",176382764],[11,"1.540.1070","31900899",40524],[11,"1.540.1070","31901101",1343459088],[11,"1.540.1070","31901142",362134127],[11,"1.540.1070","31901143",4459430],[11,"1.540.1070","31901145",7658908],[11,"1.540.1070","31909401",676428],[11,"1.540.7000","31900499",43248274],[11,"1.540.7000","31901101",282025779],[11,"1.540.7000","31901142",165567920],[11,"1.540.7000","31901143",1162603],[11,"1.540.7000","31901145",3366491],[11,"1.540.7000","31901699",995015],[11,"1.546.7000","44906199",1389300000],[12,"1.540.1070","31901143",451746200]]}]};

/* --- [msc_complementos.js] --- */
window.HFComplementosMSC = [
{"cod_ibge":4208203,"ano":2019,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":990498186.22,"emp_educacao_livre":123219715.5,"emp_saude_livre":144515627.27,"mde_91_g31":28259243.05,"mde_91_g33":1016405.48,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":13169453.37,"asps_91_g33":70000.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":111714278.04,"fun10_sem_marcador":21072272.33,"fun12_sem_marcador":null},
{"cod_ibge":4208203,"ano":2020,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":1062709766.01,"emp_educacao_livre":124620477.71,"emp_saude_livre":187254067.24,"mde_91_g31":35759986.66,"mde_91_g33":607185.08,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":17206143.92,"asps_91_g33":70000.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":119722220.72,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4208203,"ano":2021,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":1277837352.76,"emp_educacao_livre":144280767.02,"emp_saude_livre":322790495.26,"mde_91_g31":34183591.35,"mde_91_g33":685857.25,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":17979820.37,"asps_91_g33":70000.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":145139236.95,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4208203,"ano":2022,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":1135390680.37,"emp_educacao_livre":187234613.3,"emp_saude_livre":345549578.26,"mde_91_g31":39268500.0,"mde_91_g33":1071155.41,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":20135372.24,"asps_91_g33":70000.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":174130780.46,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4208203,"ano":2023,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":1425656606.51,"emp_educacao_livre":231225162.32,"emp_saude_livre":399802237.27,"mde_91_g31":54282500.02,"mde_91_g33":1077948.06,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":19800831.9,"asps_91_g33":70000.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":183584310.51,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4208203,"ano":2024,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":1573355092.36,"emp_educacao_livre":259866765.53,"emp_saude_livre":404827047.95,"mde_91_g31":59993535.42,"mde_91_g33":1397141.8,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":22688263.83,"asps_91_g33":120000.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":216760083.2,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4208203,"ano":2025,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":1629336301.35,"emp_educacao_livre":276811877.51,"emp_saude_livre":396120295.16,"mde_91_g31":63493805.76,"mde_91_g33":1492839.91,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":22941622.2,"asps_91_g33":405633.62,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":233302715.38,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4208203,"ano":2026,"mes_referencia":10,"tipo_matriz":"MSCC","emp_500_total":1733359151.13,"emp_educacao_livre":284732122.04,"emp_saude_livre":405467211.6,"mde_91_g31":68665185.0,"mde_91_g33":1818650.0,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":22844485.0,"asps_91_g33":400150.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":210921152.4,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2019,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":123289858.45,"emp_educacao_livre":26977110.59,"emp_saude_livre":22096745.49,"deducao_fundeb_500":19043128.52,"mde_91_g31":624178.0,"mde_91_g33":311019.88,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":2294248.33,"asps_91_g33":-35614.26,"asps_91_g44":0.0,"asps_91_outros":0.0,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2020,"mes_referencia":12,"tipo_matriz":"MSCE","emp_500_total":149055390.4,"emp_educacao_livre":25499766.7,"emp_saude_livre":41000090.33,"deducao_fundeb_500":18985766.12,"mde_91_g31":3663260.65,"mde_91_g33":167573.09,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":3423209.88,"asps_91_g33":34589.13,"asps_91_g44":0.0,"asps_91_outros":0.0,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2021,"mes_referencia":12,"tipo_matriz":"MSCE","emp_500_total":168549140.25,"emp_educacao_livre":36719869.73,"emp_saude_livre":49269554.28,"deducao_fundeb_500":24786205.06,"mde_91_g31":1399329.04,"mde_91_g33":198293.03,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":3556402.84,"asps_91_g33":43221.99,"asps_91_g44":0.0,"asps_91_outros":0.0,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2022,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":269533591.43,"emp_educacao_livre":50533171.17,"emp_saude_livre":61102501.11,"mde_91_g31":382873.39,"mde_91_g33":342504.52,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":3904069.36,"asps_91_g33":44455.89,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":32462886.65,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2023,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":382393962.66,"emp_educacao_livre":54100647.84,"emp_saude_livre":76411192.13,"mde_91_g31":7032036.13,"mde_91_g33":490503.79,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":5281581.07,"asps_91_g33":58463.94,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":35693779.3,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2024,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":395362480.62,"emp_educacao_livre":52917326.01,"emp_saude_livre":86036880.02,"mde_91_g31":5953543.22,"mde_91_g33":575626.82,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":7192502.29,"asps_91_g33":93605.41,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":41370341.77,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2025,"mes_referencia":12,"tipo_matriz":"MSCC","emp_500_total":457073867.29,"emp_educacao_livre":76716993.06,"emp_saude_livre":97489823.9,"mde_91_g31":5970585.59,"mde_91_g33":610000.0,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":7546504.26,"asps_91_g33":75000.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":48830018.79,"fun10_sem_marcador":null,"fun12_sem_marcador":null},
{"cod_ibge":4211306,"ano":2026,"mes_referencia":10,"tipo_matriz":"MSCC","emp_500_total":428132612.86,"emp_educacao_livre":90386240.71,"emp_saude_livre":77671946.04,"mde_91_g31":2063394.95,"mde_91_g33":462000.0,"mde_91_g44":0.0,"mde_91_outros":0.0,"asps_91_g31":6054249.18,"asps_91_g33":97396.0,"asps_91_g44":0.0,"asps_91_outros":0.0,"deducao_fundeb_500":44686089.79,"fun10_sem_marcador":null,"fun12_sem_marcador":null}
];

// Navegantes, exercício de 2022. A DCA I-C concentrou três tributos no IPTU.
// A MSC discrimina os brutos e deduções. O RREO confirma os líquidos anuais.
// Valores em centavos para preservar o fechamento antes da conversão em milhões.
window.HFTributosNavegantes2022 = (() => {
 const contas = [
 {chave:'iptu', norm:'11125000', bruto:2825258050, deducao:992141},
 {chave:'itbi', norm:'11125300', bruto:1603489723, deducao:21722467},
 {chave:'iss', norm:'11145100', bruto:5787731256, deducao:2645008}
 ];
 const bruto = contas.reduce((s,c)=>s+c.bruto,0);
 const deducao = contas.reduce((s,c)=>s+c.deducao,0);
 const liquidos = Object.fromEntries(contas.map(c=>[c.chave,c.bruto-c.deducao]));
 // Controle da série de evolução do Supabase. IRRF e demais receitas
 // tributárias entram apenas na contingência local da mesma competência.
 const irrf = 1641732243, outrasTributarias = 1545674233;
 return {codigo:4211306, ano:2022, contas, bruto, deducao, liquidos, irrf,
 tributariaPropria:bruto-deducao+irrf+outrasTributarias};
})();

/* --- [previdencia_referencias.js] --- */
// Siconfi no Supabase, razão municipal e conferências autorizadas da MSC. Centavos por competência.
// Controles em api/sql/msc_previdencia_conferir.sql e api/importar_previdencia_2025.py.
// O painel valida data, total, área e natureza antes de aplicar cada complemento.
window.HFPrevidenciaControles=[
 {
 "cod_ibge": 4208203,
 "ano": 2022,
 "mes": 12,
 "tipo": "beneficios",
 "valor": 11701007558,
 "total": 113539068037,
 "previdencia": 0,
 "fontes": "UG 28 · fontes ordinárias 1001 e 1002 · 3.1",
 "matriz": "MSCE"
 }
];

// Conferência da MSCE 2025 · valores em centavos. Fonte e ND das 34 matrizes.
window.HFPrevidenciaControles.push(
 {"cod_ibge":4201307,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":1604033808,"fontes":"3.1.90.03 · 1.500 / 3.3.91.97 · 1.500","total":24989436454,"previdencia":0,"entradas":1485,"semND":0,"novo":1601409876,"reclass31":2623932,"reclass33":0,"pagoAporte":1467959053,"pagoBeneficio":2623932,"aporteMarcado":0},
 {"cod_ibge":4201604,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":88940184,"fontes":"3.3.91.97 · 1.500, 1.500 CO 1002","total":2663426490,"previdencia":0,"entradas":429,"semND":0,"novo":88940184,"reclass31":0,"reclass33":0,"pagoAporte":88940184,"pagoBeneficio":0,"aporteMarcado":23236716},
 {"cod_ibge":4202008,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":4300000000,"fontes":"3.3.91.97 · 1.500","total":98240842834,"previdencia":0,"entradas":2224,"semND":0,"novo":4300000000,"reclass31":0,"reclass33":0,"pagoAporte":4102518358,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4202057,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":5063237113,"previdencia":0,"entradas":403,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4203006,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":552896281,"fontes":"3.3.91.97 · 1.500","total":23948025424,"previdencia":0,"entradas":904,"semND":0,"novo":552896281,"reclass31":0,"reclass33":0,"pagoAporte":552896281,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4203204,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":1220000000,"fontes":"3.3.91.97 · 2.500","total":26249300569,"previdencia":0,"entradas":614,"semND":0,"novo":1220000000,"reclass31":0,"reclass33":0,"pagoAporte":1123322742,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4203808,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":908902856,"fontes":"3.1.90.01 · 1.500 / 3.1.90.03 · 1.500 / 3.3.91.97 · 1.500","total":17074220841,"previdencia":0,"entradas":1702,"semND":0,"novo":582768294,"reclass31":326134562,"reclass33":0,"pagoAporte":581142813,"pagoBeneficio":326134562,"aporteMarcado":0},
 {"cod_ibge":4204202,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":100105956,"fontes":"3.1.90.01 · 1.500 / 3.1.90.03 · 1.500","total":100260869575,"previdencia":0,"entradas":713,"semND":0,"novo":0,"reclass31":100105956,"reclass33":0,"pagoAporte":0,"pagoBeneficio":100105956,"aporteMarcado":0},
 {"cod_ibge":4204301,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":29081551039,"previdencia":0,"entradas":1252,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4205456,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":10949690218,"previdencia":0,"entradas":664,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4206702,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":450000000,"fontes":"3.3.91.97 · 1.500","total":6322960710,"previdencia":0,"entradas":703,"semND":0,"novo":450000000,"reclass31":0,"reclass33":0,"pagoAporte":450000000,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4207007,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":2972691,"fontes":"3.1.90.03 · 1.500","total":20654176174,"previdencia":0,"entradas":1102,"semND":0,"novo":0,"reclass31":2972691,"reclass33":0,"pagoAporte":0,"pagoBeneficio":2972691,"aporteMarcado":0},
 {"cod_ibge":4208104,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":604698430,"fontes":"3.1.90.01 · 1.500 / 3.1.90.03 · 1.500 / 3.3.91.97 · 1.500","total":7198657853,"previdencia":0,"entradas":1081,"semND":51000,"novo":600000000,"reclass31":4698430,"reclass33":0,"pagoAporte":600000000,"pagoBeneficio":4698430,"aporteMarcado":0},
 {"cod_ibge":4208450,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":936096172,"fontes":"3.3.91.97 · 1.500, 2.500","total":25343951778,"previdencia":0,"entradas":1190,"semND":0,"novo":936096172,"reclass31":0,"reclass33":0,"pagoAporte":933499357,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4208906,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":65041341,"fontes":"3.1.90.01 · 1.500 / 3.1.90.03 · 1.500","total":60984242675,"previdencia":0,"entradas":1404,"semND":0,"novo":0,"reclass31":65041341,"reclass33":0,"pagoAporte":0,"pagoBeneficio":65041341,"aporteMarcado":0},
 {"cod_ibge":4209003,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":653008600,"fontes":"3.3.91.97 · 1.500","total":14280475405,"previdencia":0,"entradas":1122,"semND":0,"novo":653008600,"reclass31":0,"reclass33":0,"pagoAporte":653008600,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4209300,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":2957379,"fontes":"3.1.90.03 · 1.500","total":41056431362,"previdencia":0,"entradas":898,"semND":0,"novo":0,"reclass31":2957379,"reclass33":0,"pagoAporte":0,"pagoBeneficio":2957379,"aporteMarcado":0},
 {"cod_ibge":4210050,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":2211551857,"previdencia":0,"entradas":374,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4210308,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":41885811,"fontes":"3.3.91.97 · 1.500, 1.500 CO 1001","total":3218194954,"previdencia":0,"entradas":457,"semND":0,"novo":41885811,"reclass31":0,"reclass33":0,"pagoAporte":38559972,"pagoBeneficio":0,"aporteMarcado":11885811},
 {"cod_ibge":4210407,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":24618454,"fontes":"3.3.91.97 · 1.500","total":3366154264,"previdencia":0,"entradas":541,"semND":0,"novo":24618454,"reclass31":0,"reclass33":0,"pagoAporte":24618454,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4211306,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":422346756,"fontes":"3.3.91.97 · 1.500","total":45707386729,"previdencia":0,"entradas":1403,"semND":0,"novo":422346756,"reclass31":0,"reclass33":0,"pagoAporte":422346756,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4211751,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":8140264281,"previdencia":0,"entradas":713,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4212809,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":565741200,"fontes":"3.3.91.97 · 1.500, 2.500","total":25859410579,"previdencia":0,"entradas":1090,"semND":29246753,"novo":565741200,"reclass31":0,"reclass33":0,"pagoAporte":565741200,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4213005,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":117906346,"fontes":"3.3.91.97 · 1.500, 1.500 CO 1001, 1.500 CO 1002, 2.500, 2.500 CO 1001","total":2710386560,"previdencia":0,"entradas":575,"semND":0,"novo":117906346,"reclass31":0,"reclass33":0,"pagoAporte":117906346,"pagoBeneficio":0,"aporteMarcado":72991378},
 {"cod_ibge":4213609,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":10309541461,"previdencia":0,"entradas":627,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4214508,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":199976667,"fontes":"3.3.91.97 · 1.500, 1.500 CO 1001, 1.500 CO 1002","total":3024726611,"previdencia":0,"entradas":738,"semND":0,"novo":199976667,"reclass31":0,"reclass33":0,"pagoAporte":183896877,"pagoBeneficio":0,"aporteMarcado":105397346},
 {"cod_ibge":4215000,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":692576384,"fontes":"3.3.91.97 · 2.500","total":12382800182,"previdencia":0,"entradas":943,"semND":0,"novo":692576384,"reclass31":0,"reclass33":0,"pagoAporte":692576384,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4215307,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":3435687645,"previdencia":0,"entradas":674,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4215703,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":10008265411,"previdencia":0,"entradas":664,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4216057,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":2731455773,"previdencia":0,"entradas":521,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4217253,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":91305144,"fontes":"3.1.90.03 · 1.500 / 3.3.91.97 · 1.500","total":2577345832,"previdencia":0,"entradas":586,"semND":0,"novo":87476208,"reclass31":3828936,"reclass33":0,"pagoAporte":87476208,"pagoBeneficio":3828936,"aporteMarcado":0},
 {"cod_ibge":4217808,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":416430000,"fontes":"3.3.91.97 · 1.500","total":6639368861,"previdencia":0,"entradas":1315,"semND":0,"novo":416430000,"reclass31":0,"reclass33":0,"pagoAporte":416430000,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4218202,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":17323615838,"previdencia":0,"entradas":1558,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0},
 {"cod_ibge":4218251,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":203749910,"fontes":"3.3.91.97 · 1.500, 1.500 CO 1001, 1.500 CO 1002","total":2784536844,"previdencia":0,"entradas":278,"semND":0,"novo":203749910,"reclass31":0,"reclass33":0,"pagoAporte":203749910,"pagoBeneficio":0,"aporteMarcado":134140122}
);

// Conferência de séries por competência · centavos nominais.
window.HFPrevidenciaControles.push(
 {"cod_ibge":4209102,"ano":2019,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":107468051730,"previdencia":0,"entradas":1185,"semND":5081068,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"14100131","aporteOutros":3050847199,"pagoOutros":3050847199,"base33":0,"basePaga":0,"origemBase":""},
 {"cod_ibge":4209102,"ano":2020,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":107327930318,"previdencia":0,"entradas":927,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"14100000","aporteOutros":1506864634,"pagoOutros":1506864634,"base33":0,"basePaga":0,"origemBase":""},
 {"cod_ibge":4209102,"ano":2021,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":118894131656,"previdencia":6365691,"entradas":1056,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"14100000","aporteOutros":4351499229,"pagoOutros":4351499229,"base33":6365691,"basePaga":5919649,"origemBase":"339047 · 10010000"},
 {"cod_ibge":4209102,"ano":2022,"mes":12,"matriz":"MSCE","tipo":"msc","valor":0,"fontes":"","total":164349320422,"previdencia":9013949,"entradas":1266,"semND":0,"novo":0,"reclass31":0,"reclass33":0,"pagoAporte":0,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"1800","aporteOutros":5127034268,"pagoOutros":5127034268,"base33":9013949,"basePaga":8546606,"origemBase":"339036 · 2501, 339047 · 1501"},
 {"cod_ibge":4209102,"ano":2023,"mes":12,"matriz":"MSCE","tipo":"msc","valor":5100619682,"fontes":"3.3.91.97 · 1.500","total":183144146245,"previdencia":14571920,"entradas":1737,"semND":0,"novo":5100619682,"reclass31":0,"reclass33":0,"pagoAporte":5100619682,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"1800","aporteOutros":455698740,"pagoOutros":455698740,"base33":14571920,"basePaga":12661497,"origemBase":"339036 · 1501, 339047 · 1501"},
 {"cod_ibge":4209102,"ano":2024,"mes":12,"matriz":"MSCE","tipo":"msc","valor":5664083078,"fontes":"3.3.91.97 · 1.500","total":190224699803,"previdencia":4555207,"entradas":1845,"semND":0,"novo":5664083078,"reclass31":0,"reclass33":0,"pagoAporte":5664083078,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"","aporteOutros":0,"pagoOutros":0,"base33":4555207,"basePaga":4227895,"origemBase":"339036 · 1501, 339047 · 1501"},
 {"cod_ibge":4209102,"ano":2025,"mes":12,"matriz":"MSCE","tipo":"msc","valor":6097430524,"fontes":"3.3.91.97 · 1.500","total":213677796218,"previdencia":13898361,"entradas":1951,"semND":0,"novo":6097430524,"reclass31":0,"reclass33":0,"pagoAporte":6097430524,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"","aporteOutros":0,"pagoOutros":0,"base33":13898361,"basePaga":13170355,"origemBase":"339036 · 1501, 339047 · 1501"},
 {"cod_ibge":4209102,"ano":2026,"mes":10,"matriz":"MSCC","tipo":"msc","valor":5591284542,"fontes":"3.3.91.97 · 1.500","total":212439294478,"previdencia":25000000,"entradas":2129,"semND":0,"novo":5591284542,"reclass31":0,"reclass33":0,"pagoAporte":4939444387,"pagoBeneficio":0,"aporteMarcado":0,"outrasFontes":"","aporteOutros":0,"pagoOutros":0,"base33":25000000,"basePaga":8055317,"origemBase":"339036 · 1501, 339047 · 1501"}
);

/* --- [msc_consulta.js] --- */
// Leitura sob demanda quando o painel é aberto diretamente no Mac.
// Espelha api/conciliacao_msc.py. Não inicia consultas ao carregar o módulo.
(function (window) {
 'use strict';

 const base='https://apidatalake.tesouro.gov.br/ords/cdwhprd/siconfi/tt/msc_orcamentaria';
 const antigas=['1001','1111','1211','2001','2111','2211'];
 const atuais=['1500','1501','1502','1503','1504','2500','2501','2502','2503','2504'];
 const grupos={'31':'g31','33':'g33','44':'g44'};
 const pendentes=new Map();
 let fila=Promise.resolve(), proxima=0, falhasDeRede=0;

 async function pagina(url) {
 const espera=proxima-performance.now();
 if (espera>0) await new Promise(resolve=>setTimeout(resolve,espera));
 const controle=new AbortController();
 const prazo=setTimeout(()=>controle.abort(),14000);
 try {
 proxima=performance.now()+1080;
 const resposta=await window.fetch(url,{signal:controle.signal,mode:'cors',credentials:'omit',
 redirect:'error',referrerPolicy:'no-referrer'});
 if (resposta.status!==200) throw Error('Siconfi indisponível (HTTP '+resposta.status+')');
 if (Number(resposta.headers?.get('Content-Length'))>12*1024*1024) throw Error('Página MSC muito grande');
 return await resposta.json();
 } catch (erro) {
 // Interromper a fila atual em caso de CORS ou falha do serviço. Uma nova ação pode tentar novamente.
 falhasDeRede++;
 throw erro;
 } finally { clearTimeout(prazo); }
 }

 function somar(a,b) {
 if (!Number.isSafeInteger(a+b)) throw Error('Soma fora do intervalo seguro');
 return a+b;
 }

 async function apurar(codigo,ano,mes,tipo,legado,retencao) {
 const tv=tipo==='MSCE'?'beginning_balance':'ending_balance';
 const filtro={conta_contabil:retencao?'621310100':{$like:'62213%'},valor:{$ne:0}};
 if (ano<2022) filtro.$or=antigas.map(f=>({fonte_recursos:{$like:f+'%'}}));
 else filtro.fonte_recursos={$in:legado?antigas:atuais};
 const fonte=ano<2022?/^[12](001|111|211)\d{4}$/:legado?/^[12](001|111|211)$/:/^[12]50[0-4]$/;
 const url=new URL(base);
 url.search=new URLSearchParams({an_referencia:ano,me_referencia:mes,co_tipo_matriz:tipo,
 classe_conta:6,id_tv:tv,id_ente:codigo,q:JSON.stringify(filtro),limit:5000});
 const vistos=new Set();
 const totais={emp_500_total:0,emp_educacao_livre:0,emp_saude_livre:0,fun10_sem_marcador:0,fun12_sem_marcador:0};
 for (const area of ['mde','asps']) for (const g of ['g31','g33','g44','outros']) totais[area+'_91_'+g]=0;
 let offset=0, temEmpenhos=false, deducao=null;
 for (let i=0;i<21;i++) {
 url.searchParams.set('offset',offset);
 const p=await pagina(url.href);
 if (!Array.isArray(p?.items) || p.offset!==offset || p.count!==p.items.length || p.count>5000 ||
 typeof p.hasMore!=='boolean' || (!p.count && (offset || p.hasMore))) throw Error('Página MSC incompleta');
 for (const r of p.items) {
 if (r?.cod_ibge!==codigo || r.exercicio!==ano || r.mes_referencia!==mes || r.classe_conta!==6 ||
 r.tipo_matriz!==tipo || r.tipo_valor!==tv || !fonte.test(r.fonte_recursos) ||
 !/^\d+$/.test(r.poder_orgao) || !/^\d+$/.test(r.entrada_msc) || !['C','D'].includes(r.natureza_conta) ||
 !(retencao?String(r.conta_contabil)==='621310100':/^62213\d+$/.test(r.conta_contabil)))
 throw Error('Lançamento MSC incompatível com a consulta');
 const chave=r.poder_orgao+'/'+r.entrada_msc;
 if (vistos.has(chave)) throw Error('Lançamento MSC repetido');
 vistos.add(chave);
 const centavos=Math.round(Number(r.valor)*100);
 if (!['number','string'].includes(typeof r.valor) || !/^-?\d+(\.\d{1,2})?$/.test(String(r.valor)) ||
 !Number.isSafeInteger(centavos) || !centavos ||
 centavos/100!==Number(r.valor)) throw Error('Saldo MSC inválido');
 const valor=r.natureza_conta==='C'?centavos:-centavos;
 if (retencao) {
 // Toda a conta 621310100, inclusive naturezas fora das transferências tradicionais.
 deducao=somar(deducao??0,-valor);
 continue;
 }
 if (r.natureza_despesa==null) continue;
 const nd=String(r.natureza_despesa).trimEnd();
 if (!/^\d{4,}$/.test(nd)) throw Error('Natureza de despesa inválida');
 const interna=nd.slice(2,4)==='91';
 if (!interna) {
 totais.emp_500_total=somar(totais.emp_500_total,valor);
 temEmpenhos=true;
 }
 if (String(r.poder_orgao)==='10132' || r.funcao==='09') continue;
 const fr=String(r.fonte_recursos).slice(1,4), co=String(r.complemento_fonte);
 const area=legado ? (fr==='111'?'mde':fr==='211'?'asps':null) : (co==='1001'?'mde':co==='1002'?'asps':null);
 let campo;
 if (area) {
 campo=interna ? area+'_91_'+(grupos[nd.slice(0,2)]||'outros') :
 (area==='mde'?'emp_educacao_livre':'emp_saude_livre');
 } else if ((fr==='001'||fr==='500') && ['10','12'].includes(String(r.funcao))) {
 // Somente informativo. A função não comprova a aplicação no mínimo.
 campo='fun'+r.funcao+'_sem_marcador';
 }
 if (campo) totais[campo]=somar(totais[campo],valor);
 }
 if (!p.hasMore) return retencao?deducao:temEmpenhos?totais:null;
 offset+=p.count;
 }
 throw Error('Limite de paginação da MSC');
 }

 async function consultar(codigo,ano,mes,tipo) {
 let legado=ano<2022;
 let d=await apurar(codigo,ano,mes,tipo,legado,false);
 if (!d && ano===2022) {
 legado=true;
 d=await apurar(codigo,ano,mes,tipo,legado,false);
 }
 if (!d) return null;
 if (d.emp_educacao_livre<0 || d.emp_saude_livre<0 ||
 d.emp_500_total<somar(d.emp_educacao_livre,d.emp_saude_livre)) throw Error('Totais MSC incompatíveis');
 const retido=await apurar(codigo,ano,mes,'MSCC',legado,true);
 if (retido<0) throw Error('Retenção negativa');
 for (const k of Object.keys(d)) d[k]/=100;
 return {cod_ibge:codigo,ano,mes_referencia:mes,tipo_matriz:tipo,
 deducao_fundeb_500:retido===null?null:retido/100,...d};
 }

 async function ler(codigo,ano,mes,tipo) {
 if (!/^[1-9]\d{6}$/.test(codigo) || !/^(2019|202[0-6])$/.test(ano) ||
 !/^(0?[1-9]|1[0-2])$/.test(mes) || !['MSCC','MSCE'].includes(tipo) ||
 (Number(mes)!==12 && (Number(ano)!==2026 || tipo!=='MSCC'))) throw Error('Corte MSC inválido');
 const args=[Number(codigo),Number(ano),Number(mes),tipo];
 const chave=args.join('/');
 if (!pendentes.has(chave)) {
 const inicio=falhasDeRede;
 const pedido=fila.then(()=>{
 if (inicio!==falhasDeRede) throw Error('Consulta ao Siconfi interrompida');
 return consultar(...args);
 }).finally(()=>pendentes.delete(chave));
 pendentes.set(chave,pedido);
 fila=pedido.catch(()=>{});
 }
 return pendentes.get(chave);
 }

 window.HFConsultaMSC={ler};
})(window);

/* --- [msc_conciliacao.js] --- */
// Recursos livres e mínimos constitucionais. A conciliação tem unidade e
// perímetro próprios. Não altera as áreas, os GND ou os fluxos consolidados.
(function (w) {
 'use strict';
 const fin = Number.isFinite;
 const numero = v => typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN;
 const cent = v => {
 const n = numero(v)*100, c = Math.round(n);
 return Number.isSafeInteger(c) && Math.abs(n-c)<.005 ? c : null;
 };
 const adicionar = (...v) => v.every(fin) ? v.reduce((a,b)=>a+b,0) : null;
 const validos = new Map(), pendentes = new Map();
 const chave = (codigo,r) => [codigo,r.ano,r.mes,r.matriz].join('/');
 const formatar = (v,d=2) => fin(v) ? v.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}) : '—';
 const moeda = v => !fin(v) ? '—' : 'R$ '+(v!==0 && Math.abs(v)<.005 ? formatar(v*1e6) : formatar(v)+' mi');

 // Só usamos a MSCC de dezembro como complemento de uma MSCE quando os
 // três totais de controle conferem em centavos com a série exibida.
 function confere(d,codigo,r) {
 return !!d && Number(d.cod_ibge)===Number(codigo) && Number(d.ano)===r.ano &&
 Number(d.mes_referencia)===r.mes && r.mes===12 &&
 ['MSCC','MSCE'].includes(d.tipo_matriz) &&
 (d.tipo_matriz===r.matriz || (d.tipo_matriz==='MSCC' && r.matriz==='MSCE')) &&
 ['emp_500_total','emp_educacao_livre','emp_saude_livre'].every((k,i)=>
 r.controle[i]!==null && cent(d[k])===r.controle[i]);
 }
 function obter(codigo,r) {
 const salvo=validos.get(chave(codigo,r));
 if (confere(salvo,codigo,r)) return salvo;
 const linhas=(w.HFComplementosMSC || []).filter(d=>Number(d.cod_ibge)===Number(codigo) &&
 Number(d.ano)===r.ano && Number(d.mes_referencia)===r.mes);
 return linhas.length===1 && confere(linhas[0],codigo,r) ? linhas[0] : null;
 }
 function intra(d,area) {
 return adicionar(...['g31','g33','g44','outros'].map(g=>cent(d?.[area+'_91_'+g])));
 }

 // Retenção é receita destinada pelo município ao fundo. Não usar como
 // substitutos nem os repasses recebidos nem os empenhos pagos pelo fundo.
 function calcular(r,d) {
 const escala = n => fin(n) && r.fator>0 ? n*r.fator/1e8 : null;
 const livres = cent(d?.deducao_fundeb_500);
 // DCA = contribuição municipal completa. MSC = somente fontes livres.
 // Distinguir demais fontes (ex. 718) de arredondamento da conta sintética.
 const f = livres===null || (r.retencao!==null && r.retencao-livres>Math.max(1,livres*5e-10))
 ? r.retencao : livres;
 const retencao = f !== null && f >= 0 ? f : null;
 const montar = (i,area) => {
 const livre = r.controle[i+1], valor91 = intra(d,area);
 const custo = adicionar(livre,valor91);
 const base = i===0 ? adicionar(custo,retencao) : custo;
 const oficial=r.apurado[i];
 const pendente=oficial!==null && base!==null ? oficial-base : null;
 return {livre:escala(livre), intra:escala(valor91), custo:escala(custo),
 retencao:i===0?escala(retencao):null, base:escala(base),
 oficial:escala(oficial), diferenca:escala(pendente),
 semMarcador:escala(cent(i===0?d?.fun12_sem_marcador:d?.fun10_sem_marcador))};
 };
 return {educacao:montar(0,'mde'),saude:montar(1,'asps')};
 }

 // Um município de cada vez na tela. Chamadas da mesma competência
 // compartilham a promessa. O leitor público não recebe tokens do painel.
 async function carregar(codigo,r) {
 const id=chave(codigo,r);
 if (!pendentes.has(id)) {
 const p=(async()=>{
 if (w.SupabaseIBS?.isLocalMode?.()) {
 const resp=await w.fetch('/api/v1/conciliacao-msc/'+codigo+'?ano='+r.ano+'&mes=12&tipo='+r.matriz);
 if (resp.ok) return resp.json();
 if (resp.status!==404) throw Error('MSC indisponível');
 }
 if (!w.HFConsultaMSC) await w.hfGarantirModulo('msc_consulta');
 return w.HFConsultaMSC.ler(codigo,r.ano,12,r.matriz);
 })().finally(()=>pendentes.delete(id));
 pendentes.set(id,p);
 }
 return pendentes.get(id);
 }

 function preparar(serie,dados) {
 const codigo=Number(dados.codigo);
 const registros=[];
 const historico=serie.linhas.filter(l=>l.ano>=2019 && l.ano<=2025);
 for (const l of historico) {
 const r=l.referenciaMsc;
 if (!r) continue;
 const complemento=obter(codigo,r);
 l.conciliacao=calcular(r,complemento);
 if (!complemento && r.controle.every(fin) && r.controle[0]>0 &&
 ['MSCC','MSCE'].includes(r.matriz) && r.mes===12) registros.push([l,r]);
 }
 let iniciou=false;
 return async function completar(vigente,redesenhar) {
 // A abertura da visão e a releitura da série não autorizam acesso externo.
 if (dados.consultaExternaAutorizada!==true || iniciou || !registros.length || !/^[1-9]\d{6}$/.test(String(codigo))) return;
 iniciou=true;
 let reclassificar=false;
 for (const [l,r] of [...registros].reverse()) {
 if (!vigente()) { iniciou=false; break; }
 let d;
 try { d=obter(codigo,r) || await carregar(codigo,r); }
 catch (err) {
 // Falha de transporte ou CORS bloqueia o serviço inteiro. Uma
 // competência indisponível não invalida as outras.
 if (err?.name==='TypeError' || err?.name==='AbortError') break;
 continue;
 }
 if (!confere(d,codigo,r)) continue;
 const hist=dados.historico?.find(h=>Number(h.cod_ibge)===codigo && Number(h.ano)===r.ano);
 const nova=cent(d.deducao_fundeb_500), antiga=cent(hist?.deducao_fundeb_500);
 if (nova!==null && antiga!==null && nova>antiga && nova-antiga<=cent(hist.outras_deducoes_500)) reclassificar=true;
 if (!vigente()) { iniciou=false; break; }
 validos.set(chave(codigo,r),d);
 l.conciliacao=calcular(r,d);
 redesenhar();
 }
 if (reclassificar) dados.aoConciliar?.();
 };
 }

 function dica(c) {
 const linha=(texto,e,s,classe='')=>'<div class="msc-valores '+classe+'"><span>'+texto+'</span><b>'+e+'</b><b>'+s+'</b></div>';
 const a=c.educacao,b=c.saude;
 const par=(t,k,cl)=>linha(t,moeda(a[k]),moeda(b[k]),cl);
 return linha('Conciliação','Educação','Saúde','fp-rl-tip-sep')+
 par('Modalidade 91','intra')+
 par('Com a 91','custo')+linha('Ao Fundeb',moeda(a.retencao),'—')+
 par('Diferença','diferenca')+par('RREO 14','oficial','msc-oficial');
 }

 function painel(serie,unidade) {
 const historico=serie.linhas.filter(l=>l.ano>=2019 && l.ano<=2025);
 if (!historico.some(l=>l.conciliacao)) return '';
 const tabela=(area,titulo)=>{
 const itens=historico.map(l=>l.conciliacao?.[area]);
 const cor=area==='educacao'?'#3B749B':'#116358';
 const linha=(texto,k,estilo='')=>'<tr class="'+estilo+'"><th scope="row">'+texto+'</th>'+
 itens.map(c=>{
 const v=c?.[k];
 const exibido=fin(v) && Math.abs(v)<.005 && v!==0 ? formatar(v,5) : formatar(v);
 return '<td'+(fin(v)?' title="R$ '+formatar(v*1e6)+'"':'')+'>'+exibido+'</td>';
 }).join('')+'</tr>';
 return '<tbody style="--msc-cor:'+cor+'"><tr class="msc-cab"><th scope="rowgroup">'+titulo+'</th>'+
 historico.map(l=>'<th scope="col">'+l.ano+'</th>').join('')+'</tr>'+
 linha('Empenhos livres por destinação','livre')+linha('(+) Modalidade 91','intra')+
 linha('Empenhos com a 91','custo','msc-subtotal')+
 (area==='educacao'?linha('(+) Destinado ao Fundeb','retencao')+linha('Total antes dos ajustes','base','msc-subtotal'):'')+
 linha('Diferença a conciliar','diferenca')+linha('Despesa apurada no RREO 14','oficial','msc-final')+
 (itens.some(c=>c?.semMarcador>0)?linha('Fora da soma · sem marcador¹','semMarcador','msc-info'):'')+
 '</tbody>';
 };
 const incompleto=historico.some(l=>l.conciliacao && !fin(l.conciliacao.educacao.intra));
 const sem=historico.some(l=>l.conciliacao?.educacao.semMarcador>0 || l.conciliacao?.saude.semMarcador>0);
 return '<section class="msc-painel" aria-label="Conciliação com o RREO 14">'+
 '<p class="fp-rl-chart-sub">'+unidade+' · 6º bimestre de cada ano. A destinação para MDE e ASPS pode diferir das funções 12 e 10. Este quadro inclui a modalidade 91 identificada em cada área, sem somá-la novamente à Previdência.</p>'+
 '<div class="fp-rl-tbl-wrap" role="region" aria-label="Apuração anual de MDE e ASPS" tabindex="0"><table>'+
 tabela('educacao','Educação · MDE')+tabela('saude','Saúde · ASPS')+'</table></div>'+
 '<p class="fp-rl-chart-sub">A diferença é o valor oficial menos os empenhos com a modalidade 91 e, na Educação, a contribuição municipal ao Fundeb. Os repasses recebidos do fundo ficam fora dessa conta. A elegibilidade de cada despesa depende dos Anexos 8 e 12.'+
 (sem?' ¹ Valores da função na fonte ordinária sem identificação de MDE ou ASPS, exibidos só para conferência.':'')+
 (incompleto?' O travessão indica falta de detalhamento. A consulta ao Tesouro não é automática.':'')+'</p></section>';
 }
 function consultado(rm) {
 return validos.get(chave(rm.cod_ibge,{ano:rm.ano,mes:rm.mes_referencia??12,matriz:rm.tipo_matriz}));
 }
 w.HFConciliacaoMSC={preparar,painel,dica,consultado};
})(window);

/* --- [recursos_540.js] --- */
// Série exclusiva do gráfico Recursos de livre destinação. Não modifica as
// séries usadas pelo simulador de retenções ou pela apuração dos mínimos.
(function (window) {
 'use strict';

 const milhaoCentavos=1e8;
 const inteiro=v=>{
 if (typeof v==='string' && /^\d+$/.test(v)) v=Number(v);
 return Number.isSafeInteger(v) ? v : null;
 };
 const positivo=v=>Number.isFinite(v) && v>0;
 const montante=v=>Number.isFinite(v) && v>=0;
 const emMilhoes=c=>c===null ? null : c/milhaoCentavos;

 // As duas abas usam o mesmo total anual, na moeda da tela. Somar em
 // centavos preserva a conciliação com o saldo das seis fontes.
 function receitaAnual(livre,fundo) {
 const l=montante(livre) ? Math.round(livre*milhaoCentavos) : null;
 const f=montante(fundo) ? Math.round(fundo*milhaoCentavos) : null;
 return {pilha1Livre:emMilhoes(l),pilha2Fundeb:emMilhoes(f),
 receitaTotal:l===null || f===null ? null : emMilhoes(l+f)};
 }

 // Valores do Supabase em reais. Conferir a receita líquida e os grupos
 // em centavos, antes da conversão para milhões e da correção monetária.
 function centavos(v) {
 if (typeof v!=='string' && !Number.isFinite(v)) return null;
 const partes=/^(-?\d+)(?:\.(\d{1,2})0*)?$/.exec(String(v));
 if (!partes) return null;
 const c=Number(partes[1]+(partes[2]??'').padEnd(2,'0'));
 return Number.isSafeInteger(c) ? c : null;
 }

 function porExercicio(lista,codigo) {
 const mapa=new Map();
 for (const r of Array.isArray(lista) ? lista : []) {
 if (codigo!=null && inteiro(r?.cod_ibge)!==codigo) continue;
 const ano=inteiro(r?.ano);
 if (ano>=2019 && ano<=2050) mapa.set(ano,mapa.has(ano) ? null : r);
 }
 return mapa;
 }

 function valido(r,ano) {
 const mes=inteiro(r?.mes_referencia);
 return (mes===12 || (ano===2026 && mes>=1 && mes<12 && r.tipo_matriz==='MSCC')) &&
 (r.tipo_matriz==='MSCE' || r.tipo_matriz==='MSCC');
 }

 function possui540(r,ano,medida) {
 const total=r?.fontes_540;
 if (!(inteiro(r?.linhas_540)>0) || !Array.isArray(total) || !total.length ||
 new Set(total).size!==total.length) return false;
 const padrao=ano<2022 ? /^[12](?:1120000|1130000|1160000|1160060|1160040|1510000)$/ : /^[12]540$/;
 if (!total.every(f=>typeof f==='string' && padrao.test(f))) return false;
 if (ano>=2022) return r.fundo_historico===false && r.conflito_540!==true;
 // As classificações 112/113 e 116 são alternativas. Uma receita
 // inequívoca pode coexistir com empenhos mistos, ou o inverso.
 // A fonte 151 isolada identifica somente rendimentos.
 const separado=lista=>lista.some(f=>/^[12]11[23]/.test(f));
 const conjunto=lista=>lista.some(f=>/^[12]116/.test(f));
 const mistura=separado(total) && conjunto(total);
 if (r.fundo_historico!==!mistura || (r.conflito_540===true)!==mistura) return false;
 const temAbertura=r.fontes_receita_hist!=null || r.fontes_empenho_hist!=null;
 const fontes=temAbertura ? r[medida] : total;
 if (!Array.isArray(fontes) || !fontes.length || new Set(fontes).size!==fontes.length ||
 !fontes.every(f=>total.includes(f))) return false;
 return separado(fontes)!==conjunto(fontes);
 }

 function receita540(r) {
 const bruta=centavos(r.rec_bruta_540), ded=centavos(r.rec_ded_540), liq=centavos(r.rec_liq_540);
 if (!(bruta>0) || ded===null || ded>0 || !montante(liq) || bruta+ded!==liq) return null;
 return {fundo:emMilhoes(liq),bruta540:emMilhoes(bruta),ded540:emMilhoes(ded)};
 }

 function grupos540(r) {
 const gnd=[r.emp_g31,r.emp_g33,r.emp_g44,r.emp_outros].map(centavos);
 const total=centavos(r.emp_total_540);
 if (!(total>0) || !gnd.every(montante) || total!==gnd.reduce((s,c)=>s+c,0) ||
 centavos(r.saldo_sem_nd_540)!==0) return null;
 return gnd.map(emMilhoes);
 }

 // A abertura antiga das livres substitui a classificação anterior dos
 // empenhos. O quadro de despesas recebe os valores nominais em reais.
 function gruposLivresHistoricos(r,codigo,ano) {
 if (!Array.isArray(r.emp_livres_hist) || r.emp_livres_hist.length!==4) return null;
 const gnd=Array.from(r.emp_livres_hist,centavos);
 const saldo=centavos(r.saldo_sem_nd_hist);
 if (saldo===null || !gnd.every(montante)) return null;
 const total=gnd.reduce((s,c)=>s+c,0);
 if (!Number.isSafeInteger(total) || total<=0) return null;
 return {codigo,ano,mes:inteiro(r.mes_referencia),matriz:r.tipo_matriz,gnd:gnd.map(c=>c/100),saldoND:saldo/100};
 }

 function preparar({codigo,linhas,historico}) {
 const cod=inteiro(codigo);
 const dados={codigo:cod,anosLivres:[],livresHistoricos:{},fundebPorAno:{},receitaLivreCorte:null,porAno:{}};
 if (!/^42\d{5}$/.test(String(cod))) return dados;
 const msc=porExercicio(linhas,cod), originais=porExercicio(historico,cod);
 for (let ano=2019; ano<=2026; ano++) {
 const nova=msc.get(ano);
 const r=valido(nova,ano) ? nova : null;
 const h=ano>=2023 && ano<=2025 ? originais.get(ano) : undefined;
 const antigo=ano<2022 || (ano===2022 && (cod===4203154 || cod===4212601));
 const livreHistorico=antigo && r?.livre_historico===true;
 const empenhos=livreHistorico ? gruposLivresHistoricos(r,cod,ano) : null;
 if (empenhos) dados.livresHistoricos[ano]=empenhos;
 if (!antigo || empenhos) dados.anosLivres.push(ano);

 // Desde 2023 a própria carga consulta a receita da tabela anterior.
 // Se ambas as tabelas a trazem, exigir o mesmo corte e o mesmo valor.
 const original=valido(h,ano) ? centavos(h.rec_liq_500) : null;
 const atual=r?.livre_historico===antigo ? centavos(r.rec_liq_500) : null;
 let livre=original>0 ? original : atual;
 if ((antigo && !livreHistorico) || !(livre>0) || nova===null || h===null ||
 (original>0 && r?.rec_liq_500!=null && (h.tipo_matriz!==r.tipo_matriz || original!==atual)))
 livre=null;

 const mes=inteiro(r?.mes_referencia) ?? (original>0 ? 12 : null);
 const tem540=possui540(r,ano,'fontes_receita_hist');
 const receita=tem540 ? receita540(r) : null;
 const gnd=possui540(r,ano,'fontes_empenho_hist') ? grupos540(r) : null;
 // Abertura e receita têm controles independentes. Uma divergência de
 // empenhos não invalida uma arrecadação comprovada da mesma fonte.
 const haMovimento=inteiro(r?.linhas_540)>0;
 if (haMovimento) dados.fundebPorAno[ano]={ano,cod_ibge:cod,mes,matriz:r.tipo_matriz,gnd,revisar:!gnd};
 if (ano===2026 && livre!==null) dados.receitaLivreCorte=livre/100;
 dados.porAno[ano]={livre:emMilhoes(livre),mes,livreHistorico,fundoHistorico:tem540 && ano<2022,
 revisar540:haMovimento && !receita,...(receita ?? {fundo:null,bruta540:null,ded540:null})};
 }
 return dados;
 }

 // A unidade da série do simulador é R$ milhões, na moeda escolhida na tela.
 // Usar somente a retenção como base de projeção, nunca como recebimento.
 function aplicar({dados,serie,historico,fator=()=>1}) {
 const origem=porExercicio(serie), base=porExercicio(historico).get(2025);
 const observados=dados?.porAno ?? {};
 const converter=(v,f)=>montante(v) && positivo(f) ? v*f : null;
 const retida=[base?.pilha2FundebDca,base?.retencaoLivre,base?.retencaoFundeb].find(positivo);
 const fundo25=converter(observados[2025]?.fundo,fator(2025));
 const relacao=positivo(retida) && montante(fundo25) ? fundo25/retida : null;
 const fim=observados[2026]?.mes===12 ? 2026 : 2025;
 const saida=[];
 for (let ano=2019;ano<=fim;ano++) {
 const r=origem.get(ano), obs=observados[ano], f=fator(ano);
 const livre=converter(obs?.livre,f), fundo=converter(obs?.fundo,f);
 const livreHistorico=obs?.livreHistorico===true, fundoHistorico=obs?.fundoHistorico===true;
 // O detalhe de receita do período anterior a 2023 é da DCA e não
 // constitui uma abertura da MSC das fontes livres.
 const detalhe=ano>=2023 && ano<=2025 && r?.origemMsc===true && livre!==null &&
 [r.receitaBruta,r.retencaoLivre,r.outrasDeducoes].every(montante) &&
 Math.abs(r.receitaBruta-r.retencaoLivre-r.outrasDeducoes-livre)<.5/milhaoCentavos;
 saida.push({ano,projetado:false,somente540:true,origemMsc:livre!==null,
 livreHistorico,fundoHistorico,equivalenciaHistorica:livreHistorico || fundoHistorico,revisar540:obs?.revisar540===true,
 ...receitaAnual(livre,fundo),fundebRecebidoNom:obs?.fundo ?? null,
 // Comparativos do RPPS usados apenas nas notas de conferência.
 aporteRppsCent:r?.aporteRppsCent ?? null,aporteRppsOrcCent:r?.aporteRppsOrcCent ?? null,
 fonteFundeb:fundo===null ? null : fundoHistorico ? 'MSC · receita líquida equivalente à 540' : 'MSC · receita líquida da fonte 540',
 receitaBruta:detalhe ? r.receitaBruta : null,outrasDeducoes:detalhe ? r.outrasDeducoes : null,
 retencaoLivre:detalhe ? r.retencaoLivre : null,retencaoFundebNom:detalhe ? r.retencaoLivre/f : null,
 ajusteFundeb:null,ajusteLivre:null});
 }

 // A competência parcial de 2026 é exclusiva do quadro de fechamento.
 // A barra anual segue a projeção até a disponibilidade de dezembro.
 const temLivre=positivo(observados[2025]?.livre) && positivo(fator(2025));
 for (const [ano,r] of [...origem].sort(([a],[b])=>a-b)) {
 if (ano<=fim || !r || r.projetado!==true) continue;
 const livre=temLivre && montante(r.pilha1Livre) ? r.pilha1Livre : null;
 const fundo=montante(r.retencaoLivre) && relacao!==null ? r.retencaoLivre*relacao : null;
 saida.push({...r,ano,somente540:true,equivalenciaHistorica:false,origemMsc:false,
 ...receitaAnual(livre,fundo),fundebRecebidoNom:null,
 fonteFundeb:fundo===null ? null : 'Projeção da receita líquida da fonte 540',
 ajusteLivre:livre===null ? null : r.ajusteLivre ?? null,
 ajusteFundeb:fundo===null ? null : fundo-r.retencaoLivre});
 }
 return saida;
 }

 // Entradas e saída em milhões. Tratar uma fração de centavo dos
 // fatores de correção sem gerar um saldo positivo ou negativo fictício.
 function saldo(receita,empenhos) {
 if (!montante(receita) || !montante(empenhos)) return null;
 const r=Math.round(receita*milhaoCentavos),d=Math.round(empenhos*milhaoCentavos);
 return Number.isSafeInteger(r) && Number.isSafeInteger(d) ? (r-d)/milhaoCentavos : null;
 }
 window.HFRecursos540=Object.freeze({preparar,aplicar,saldo});
})(window);

// Marca o módulo consolidado e todos os aliases legados como carregados
(function (w) {
  w.__HF_MOD_LOADED__ = w.__HF_MOD_LOADED__ || {};
  [
    'msc_sc_apoio',
    'msc_referencias',
    'msc_complementos',
    'previdencia_referencias',
    'msc_consulta',
    'msc_conciliacao',
    'recursos_540'
  ].forEach(function (nome) { w.__HF_MOD_LOADED__[nome] = true; });
})(window);
