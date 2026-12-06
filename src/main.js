import { Amplify } from "aws-amplify";
import { generateClient } from "aws-amplify/data";
import { uploadData, getUrl, remove } from "aws-amplify/storage";
import { signIn, signUp, confirmSignUp, confirmSignIn, signOut, fetchAuthSession, resetPassword, confirmResetPassword, resendSignUpCode, sendUserAttributeVerificationCode, confirmUserAttribute, fetchUserAttributes } from "aws-amplify/auth";
import outputs from "../amplify_outputs.json";
import { DISTRITOS } from "./distritos.js";
import { ITIN_ANP } from "./itinerarios.js";

Amplify.configure(outputs);
const client = generateClient();


/* ======= AJUSTES ======= */
const FOTO = "/assets/pastor-eduardo.jpg";    // foto em data:image/jpeg;base64,...
/* Dados oficiais — preencher com o calendário e os itinerários reais da ANP.
   Formato: "id-do-departamento": [{nome:"...", data:"2027-02-14", desc:"..."}] */
/* Ícones dos departamentos: "igreja" = símbolo oficial azul em todos; "logos" = logo oficial de cada departamento (LOGOS) */
const MODO = "igreja";
const LOGOS = {};   // "id-do-departamento": "data:image/png;base64,..."
/* Plano de Desenvolvimento Ministerial — Prioridades e compromissos pastorais (Associação Ministerial ANP) */
const PDM = [["Comunhão","Oração, Bíblia, Espírito de Profecia e Lição"],["Família","Tempo, culto e diálogo em casa"],["Mobilização","Membros ativos e novos líderes"],
 ["Pregação","Mensagens bíblicas e cristocêntricas"],["Visitação","Cada família alcançada, com os líderes"],["Administração","Planos, organização e patrimônio"],
 ["Crescimento","Capacitação pessoal contínua"],["Relacionamento","Presença e boa convivência"],["Liderança","Inspirar e gerir com ética"],
 ["Missão","Levar pessoas a Cristo e formar discípulos"],["Capacitação","Discipulado e treinamento de líderes"],["Saúde","Corpo, mente, descanso e exames"]];
/* Fotos dos departamentais — extraídas do Itinerário ANP 2027 */
const slug = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, "-");
const FOTOS = Object.fromEntries(["Walter Teixeira","Wesley Reis","Ronei Pereira","Allysson Santiago","Antonio Carlos Maurici","Antônio Carrafa","Cláudia Graepp","Edinaldo Juarez","Ewert Guzman","Jederson Zukovski","Ludmila Reis","Luiz Fernando","Vanessa Otaviano","Wellington Graepp"].map(n => [n, `/assets/lideres/${slug(n)}.jpg`]));
/* Grandes frentes de evangelismo 2027 — datas do itinerário ANP; as demais serão confirmadas no calendário anual */
const TODOS = "*";
const FRENTES = [
 {nome:"Missão Calebe", data:"2027-01-16", fim:"2027-01-31", deps:["jovens","servico-voluntario"]},
 {nome:"10 Dias de Oração", data:"2027-02-18", fim:"2027-02-27", deps:["mulher","associacao-ministerial"]},
 {nome:"Semana Santa", data:"2027-03-20", fim:"2027-03-27", deps:[TODOS]},
 {nome:"Semana Jovem · Semana de Oração JA", data:"2027-07-24", fim:"2027-07-31", deps:[TODOS]},
 {nome:"Evangelismo de Primavera", data:"2027-09-11", fim:"2027-09-18", desc:"Batismo 18/09", deps:[TODOS]},
 {nome:"Evangelismo de Novembro", data:"2027-11-20", fim:"2027-11-27", deps:[TODOS]}
];
/* Calendário de Eventos ANP 2027 — atividades ligadas aos departamentos (fonte: PDF da ANP) */
const AG = [{"k": "2027-01-05|CAMPORI DSA", "n": "Campori DSA", "d": "2027-01-05", "f": "2027-01-10", "o": "DSA", "p": ["desbravadores"], "ev": 0, "tr": 0}, {"k": "2027-01-23|TREINAMENTO INTEGRADO - LONDRINA", "n": "Treinamento Integrado - Londrina", "d": "2027-01-23", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 1}, {"k": "2027-01-24|TREINAMENTO INTEGRADO - CAMBARÁ", "n": "Treinamento Integrado - Cambará", "d": "2027-01-24", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 1}, {"k": "2027-01-30|TREINAMENTO INTEGRADO - MARINGÁ", "n": "Treinamento Integrado - Maringá", "d": "2027-01-30", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 1}, {"k": "2027-01-31|TREINAMENTO INTEGRADO - PARANAVAÍ", "n": "Treinamento Integrado - Paranavaí", "d": "2027-01-31", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 1}, {"k": "2027-02-05|ACAMPS DE CARNAVAL", "n": "Acamps de Carnaval", "d": "2027-02-05", "f": "2027-02-10", "o": "ANP", "p": ["jovens"], "ev": 0, "tr": 0}, {"k": "2027-02-06|ENCONTRO DE LÍDERES MM (DISTRITAIS E COORDENADORAS)", "n": "Encontro de Líderes MM (distritais e Coordenadoras)", "d": "2027-02-06", "f": "", "o": "ANP", "p": ["mulher"], "ev": 0, "tr": 1}, {"k": "2027-02-12|MENTORIA ON-LINE - LÍDERES DO MINISTERIO DO HOMEM", "n": "Mentoria On-line - Líderes do Ministério do Homem", "d": "2027-02-12", "f": "", "o": "ANP", "p": ["homem"], "ev": 0, "tr": 1}, {"k": "2027-02-13|ENCONTRO DE DISTRITAIS DA SECRETARIA DA ESCOLA SABATINA", "n": "Encontro de Distritais da Secretaria da Escola Sabatina", "d": "2027-02-13", "f": "", "o": "ANP", "p": ["escola-sabatina"], "ev": 0, "tr": 1}, {"k": "2027-02-13|ENCONTRO LÍDERES DO MM", "n": "Encontro Líderes do MM", "d": "2027-02-13", "f": "", "o": "ANP", "p": ["mulher"], "ev": 0, "tr": 1}, {"k": "2027-02-13|ENCONTRO DE LÍDERES MC (DISTRITAIS E COORDENADORAS)", "n": "Encontro de Líderes MC (distritais e Coordenadoras)", "d": "2027-02-13", "f": "", "o": "ANP", "p": ["crianca"], "ev": 0, "tr": 1}, {"k": "2027-02-13|Treinamento ANP", "n": "Treinamento ANP", "d": "2027-02-13", "f": "", "o": "ANP", "p": ["tesouraria"], "ev": 0, "tr": 1}, {"k": "2027-02-14|PLANTÃO MC - VIVOS EM JESUS", "n": "Plantão MC - Vivos em Jesus", "d": "2027-02-14", "f": "", "o": "ANP", "p": ["crianca"], "ev": 0, "tr": 0}, {"k": "2027-02-18|10 DIAS DE CLAMOR", "n": "10 Dias de Clamor", "d": "2027-02-18", "f": "2027-02-27", "o": "DSA", "p": ["mulher"], "ev": 0, "tr": 0}, {"k": "2027-02-19|CONCÍLIO DE DISTRITAIS JA", "n": "Concílio de Distritais JA", "d": "2027-02-19", "f": "2027-02-21", "o": "ANP", "p": ["jovens"], "ev": 0, "tr": 1}, {"k": "2027-02-23|TREINAMENTO DE OYIM USB", "n": "Treinamento de OYIM USB", "d": "2027-02-23", "f": "2027-02-25", "o": "USB", "p": ["jovens"], "ev": 0, "tr": 1}, {"k": "2027-02-27|START HOPE", "n": "Start Hope", "d": "2027-02-27", "f": "", "o": "Educação ANP", "p": ["evangelismo", "escola-biblica"], "ev": 1, "tr": 0}, {"k": "2027-02-27|DIA D (27/02) ESTUDOS BÍBLICOS/ONE VOICE NAS CASAS", "n": "Dia D (27/02) Estudos Bíblicos/One Voice Nas Casas", "d": "2027-02-27", "f": "", "o": "ANP", "p": ["comunicacao", "ministerio-pessoal", "evangelismo", "escola-biblica"], "ev": 1, "tr": 0}, {"k": "2027-02-28|CONVENÇÃO MDA", "n": "Convenção MDA", "d": "2027-02-28", "f": "", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 1}, {"k": "2027-02-28|CONCILIO DE MINISTERIAIS E LÍDERES AFAM NA FAP", "n": "Concílio de Ministeriais e Líderes AFAM na FAP", "d": "2027-02-28", "f": "2027-03-04", "o": "USB", "p": ["associacao-ministerial"], "ev": 0, "tr": 1}, {"k": "2027-03-05|ENCONTRO HOMENS DO REINO LDR", "n": "Encontro Homens do Reino LDR", "d": "2027-03-05", "f": "", "o": "ANP", "p": ["homem"], "ev": 0, "tr": 1}, {"k": "2027-03-05|INÍCIO DA COMUNIDADE HOPE", "n": "Início da Comunidade Hope", "d": "2027-03-05", "f": "", "o": "Educação ANP", "p": ["evangelismo", "escola-biblica"], "ev": 1, "tr": 0}, {"k": "2027-03-06|TREINAMENTO DA DIRETORIA MDA", "n": "Treinamento da Diretoria MDA", "d": "2027-03-06", "f": "2027-03-07", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 1}, {"k": "2027-03-07|CONCÍLIO MJA E COMUNICAÇÃO", "n": "Concílio MJA e Comunicação", "d": "2027-03-07", "f": "2027-03-10", "o": "USB", "p": ["jovens", "comunicacao"], "ev": 0, "tr": 1}, {"k": "2027-03-07|CONCÍLIO DE COLPORTORES PERMANENTES NA CPB", "n": "Concílio de Colportores Permanentes na CPB", "d": "2027-03-07", "f": "2027-03-10", "o": "USB", "p": ["publicacoes"], "ev": 0, "tr": 1}, {"k": "2027-03-08|CONCÍLIO DE EVANGELISTAS E MIPES", "n": "Concílio de Evangelistas e MIPES", "d": "2027-03-08", "f": "2027-03-11", "o": "USB", "p": ["ministerio-pessoal", "evangelismo"], "ev": 1, "tr": 1}, {"k": "2027-03-09|ENCONTRO PASTORAL ESCOLAR", "n": "Encontro Pastoral Escolar", "d": "2027-03-09", "f": "2027-03-10", "o": "USB", "p": [], "ev": 0, "tr": 1}, {"k": "2027-03-11|CONCÍLIO SVA", "n": "Concílio SVA", "d": "2027-03-11", "f": "", "o": "USB", "p": ["servico-voluntario"], "ev": 0, "tr": 1}, {"k": "2027-03-12|ENCONTRO HOMENS DO REINO MGÁ", "n": "Encontro Homens do Reino MGÁ", "d": "2027-03-12", "f": "", "o": "ANP", "p": ["homem"], "ev": 0, "tr": 1}, {"k": "2027-03-13|ENCONTRO DE COMUNICADORES", "n": "Encontro de Comunicadores", "d": "2027-03-13", "f": "", "o": "ANP", "p": ["comunicacao"], "ev": 0, "tr": 1}, {"k": "2027-03-13|ENCONTRO DE DISTRITAIS DE EVANGELISMO, MINISTÉRIO PESSOAL E NOVO TEMPO", "n": "Encontro de Distritais de Evangelismo, Ministério Pessoal e Novo Tempo", "d": "2027-03-13", "f": "2027-03-14", "o": "ANP", "p": ["ministerio-pessoal", "evangelismo", "escola-biblica"], "ev": 1, "tr": 1}, {"k": "2027-03-13|ENCONTRO DE LÍDERES MA (DISTRITAIS E COORDENADORES)", "n": "Encontro de Líderes MA (distritais e Coordenadores)", "d": "2027-03-13", "f": "", "o": "ANP", "p": ["adolescente"], "ev": 0, "tr": 1}, {"k": "2027-03-14|PLANTÃO MA", "n": "Plantão MA", "d": "2027-03-14", "f": "", "o": "ANP", "p": ["adolescente"], "ev": 0, "tr": 0}, {"k": "2027-03-18|MENTORIA ON-LINE LÍDERES DO MIN. FAMÍLIA", "n": "Mentoria On-line Líderes do Min. Família", "d": "2027-03-18", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-03-20|DIA MUNDIAL DO JOVEM ADVENTISTA", "n": "Dia Mundial do Jovem Adventista", "d": "2027-03-20", "f": "", "o": "DSA", "p": ["jovens"], "ev": 0, "tr": 0}, {"k": "2027-03-22|SEMANA DE ORAÇÃO - UNIDADES", "n": "Semana de Oração - Unidades", "d": "2027-03-22", "f": "2027-03-25", "o": "Educação ANP", "p": ["educacao"], "ev": 0, "tr": 0}, {"k": "2027-03-27|13º SÁBADO - TUDO COMEÇA EM CASA", "n": "13º Sábado - Tudo Começa em Casa", "d": "2027-03-27", "f": "", "o": "ANP", "p": ["familia", "escola-sabatina"], "ev": 0, "tr": 0}, {"k": "2027-03-31|ADORAÇÃO EM FAMÍLIA", "n": "Adoração em Família", "d": "2027-03-31", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 0}, {"k": "2027-04-03|PLANTIO E REVITALIZAÇÃO", "n": "Plantio e Revitalização", "d": "2027-04-03", "f": "2027-04-04", "o": "ANP", "p": ["evangelismo", "ministerio-global", "presidencia"], "ev": 1, "tr": 0}, {"k": "2027-04-04|CURSO DE NOIVOS - MGÁ", "n": "Curso de Noivos - MGÁ", "d": "2027-04-04", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-04-05|INÍCIO DAS CLASSES BÍBLICAS - UNIDADES", "n": "Início das Classes Bíblicas - Unidades", "d": "2027-04-05", "f": "2027-04-09", "o": "Educação ANP", "p": ["escola-biblica"], "ev": 0, "tr": 0}, {"k": "2027-04-09|LANÇAMENTO CURSO DE LIDERANÇA FEMININA", "n": "Lançamento Curso de Liderança Feminina", "d": "2027-04-09", "f": "", "o": "ANP", "p": ["mulher"], "ev": 0, "tr": 1}, {"k": "2027-04-11|TREINAMENTO DE CLUBES VIDA E SAÚDE", "n": "Treinamento de Clubes Vida e Saúde", "d": "2027-04-11", "f": "", "o": "ANP", "p": ["saude"], "ev": 0, "tr": 1}, {"k": "2027-04-11|CURSO DE NOIVOS - LONDRINA", "n": "Curso de Noivos - Londrina", "d": "2027-04-11", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-04-17|ENCONTRO DE GRUPOS MUSICAIS", "n": "Encontro de Grupos Musicais", "d": "2027-04-17", "f": "", "o": "ANP", "p": ["musica"], "ev": 0, "tr": 1}, {"k": "2027-04-17|SÁBADO IGREJA ACOLHEDORA", "n": "Sábado Igreja Acolhedora", "d": "2027-04-17", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 0}, {"k": "2027-04-18|TREINAMENTO DA EQUIPE DISTRITAL DE MORDOMIA CRISTÃ (EDMC)", "n": "Treinamento da Equipe Distrital de Mordomia Cristã (EDMC)", "d": "2027-04-18", "f": "", "o": "ANP", "p": ["mordomia"], "ev": 0, "tr": 1}, {"k": "2027-04-18|Encontro Secretaria", "n": "Encontro Secretaria", "d": "2027-04-18", "f": "", "o": "ANP", "p": ["secretaria"], "ev": 0, "tr": 1}, {"k": "2027-04-22|SANTA CONVOCAÇÃO", "n": "Santa Convocação", "d": "2027-04-22", "f": "", "o": "ANP", "p": ["associacao-ministerial", "presidencia"], "ev": 0, "tr": 0}, {"k": "2027-04-23|FINAL DE SEMANA DE REAVIVAMENTO", "n": "Final de Semana de Reavivamento", "d": "2027-04-23", "f": "2027-04-25", "o": "ANP", "p": ["associacao-ministerial"], "ev": 0, "tr": 0}, {"k": "2027-04-25|IV CONCURSO BOM DE BÍBLIA AFAM ONLINE", "n": "IV Concurso Bom de Bíblia AFAM Online", "d": "2027-04-25", "f": "", "o": "DSA", "p": ["associacao-ministerial", "escola-sabatina", "escola-biblica"], "ev": 0, "tr": 1}, {"k": "2027-04-26|CONCÍLIO MM E MCA", "n": "Concílio MM e MCA", "d": "2027-04-26", "f": "2027-04-29", "o": "USB", "p": ["crianca", "adolescente", "mulher"], "ev": 0, "tr": 1}, {"k": "2027-04-26|COPA BÍBLICA: FASE 1", "n": "Copa Bíblica: Fase 1", "d": "2027-04-26", "f": "2027-04-30", "o": "Educação ANP", "p": ["educacao"], "ev": 0, "tr": 0}, {"k": "2027-05-01|ENCONTRO MAP", "n": "Encontro MAP", "d": "2027-05-01", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 1}, {"k": "2027-05-01|DIAS DE SEMEADURA", "n": "Dias de Semeadura", "d": "2027-05-01", "f": "2027-05-07", "o": "USB", "p": ["ministerio-pessoal", "mordomia"], "ev": 1, "tr": 0}, {"k": "2027-05-07|ENCONTRO HOMENS DO REINO PARANAVAÍ", "n": "Encontro Homens do Reino Paranavaí", "d": "2027-05-07", "f": "", "o": "ANP", "p": ["homem"], "ev": 0, "tr": 1}, {"k": "2027-05-08|Treinamento ANP", "n": "Treinamento ANP", "d": "2027-05-08", "f": "", "o": "ANP", "p": ["tesouraria"], "ev": 0, "tr": 1}, {"k": "2027-05-09|SEMANA DO LENÇO AVT", "n": "Semana do Lenço AVT", "d": "2027-05-09", "f": "2027-05-14", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 0}, {"k": "2027-05-14|ENCONTRO HOMENS DO REINO CAMBARÁ", "n": "Encontro Homens do Reino Cambará", "d": "2027-05-14", "f": "", "o": "ANP", "p": ["homem"], "ev": 0, "tr": 1}, {"k": "2027-05-15|SÁBADO DA CRIANÇA ADVENTISTA", "n": "Sábado da Criança Adventista", "d": "2027-05-15", "f": "", "o": "ANP", "p": ["crianca"], "ev": 0, "tr": 0}, {"k": "2027-05-15|DIA MUNDIAL DOS AVENTUREIROS", "n": "Dia Mundial dos Aventureiros", "d": "2027-05-15", "f": "", "o": "ANP", "p": ["desbravadores", "crianca"], "ev": 0, "tr": 0}, {"k": "2027-05-16|ESCOLA DE EVANGELISMO", "n": "Escola de Evangelismo", "d": "2027-05-16", "f": "2027-05-22", "o": "USB", "p": ["evangelismo"], "ev": 1, "tr": 1}, {"k": "2027-05-17|COPA BÍBLICA: FASE 2 (UNIDADES)", "n": "Copa Bíblica: Fase 2 (unidades)", "d": "2027-05-17", "f": "2027-05-21", "o": "Educação ANP", "p": ["educacao"], "ev": 0, "tr": 0}, {"k": "2027-05-22|TRIMESTRAL MCA - MARINGÁ", "n": "Trimestral MCA - Maringá", "d": "2027-05-22", "f": "", "o": "ANP", "p": ["crianca", "adolescente"], "ev": 0, "tr": 0}, {"k": "2027-05-22|ENCONTRO DE PROFESSORES ES - MARINGÁ", "n": "Encontro de Professores ES - Maringá", "d": "2027-05-22", "f": "", "o": "ANP", "p": ["escola-sabatina"], "ev": 0, "tr": 1}, {"k": "2027-05-23|TRIMESTRAL MCA - LONDRINA", "n": "Trimestral MCA - Londrina", "d": "2027-05-23", "f": "", "o": "ANP", "p": ["crianca", "adolescente"], "ev": 0, "tr": 0}, {"k": "2027-05-23|ENCONTRO DE PROFESSORES - ES LONDRINA", "n": "Encontro de Professores - ES Londrina", "d": "2027-05-23", "f": "", "o": "ANP", "p": ["escola-sabatina"], "ev": 0, "tr": 1}, {"k": "2027-05-23|IN MISSION E CONCÍLIO", "n": "In Mission e Concílio", "d": "2027-05-23", "f": "2027-05-26", "o": "USB", "p": ["jovens", "servico-voluntario"], "ev": 1, "tr": 1}, {"k": "2027-05-27|I WILL GO", "n": "I Will Go", "d": "2027-05-27", "f": "2027-05-29", "o": "USB", "p": ["jovens", "servico-voluntario"], "ev": 1, "tr": 0}, {"k": "2027-05-29|SÁBADO DA CRIAÇÃO", "n": "Sábado da Criação", "d": "2027-05-29", "f": "", "o": "USB", "p": [], "ev": 0, "tr": 0}, {"k": "2027-05-30|IV CONCURSO BOM DE BÍBLIA AFAM ONLINE", "n": "IV Concurso Bom de Bíblia AFAM Online", "d": "2027-05-30", "f": "", "o": "DSA", "p": ["associacao-ministerial", "escola-sabatina", "escola-biblica"], "ev": 0, "tr": 1}, {"k": "2027-05-30|SEMANA DO LENÇO - MEL", "n": "Semana do Lenço - MEL", "d": "2027-05-30", "f": "2027-06-04", "o": "USB", "p": [], "ev": 0, "tr": 0}, {"k": "2027-06-05|TREINAMENTO IMERSÃO - LONDRINA", "n": "Treinamento Imersão - Londrina", "d": "2027-06-05", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 1}, {"k": "2027-06-05|SÁBADO MISSIONÁRIO MULHER", "n": "Sábado Missionário Mulher", "d": "2027-06-05", "f": "", "o": "ANP", "p": ["mulher"], "ev": 0, "tr": 0}, {"k": "2027-06-06|CONGRESSO MM - CADA MULHER UMA VOZ", "n": "Congresso MM - Cada Mulher uma Voz", "d": "2027-06-06", "f": "", "o": "ANP", "p": ["mulher"], "ev": 0, "tr": 1}, {"k": "2027-06-06|CONCÍLIO DE LÍDERES ESTUDANTES", "n": "Concílio de Líderes Estudantes", "d": "2027-06-06", "f": "2027-06-08", "o": "USB", "p": ["jovens", "publicacoes"], "ev": 0, "tr": 1}, {"k": "2027-06-11|FIM DE SEMANA DA FAMÍLIA - TUDO COMEÇA EM", "n": "Fim de Semana da Família - Tudo Começa em", "d": "2027-06-11", "f": "2027-06-13", "o": "USB", "p": ["familia"], "ev": 0, "tr": 0}, {"k": "2027-06-17|MENTORIA ON-LINE LÍDERES DO MIN. FAMÍLIA", "n": "Mentoria On-line Líderes do Min. Família", "d": "2027-06-17", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-06-19|TREINAMENTO IMERSÃO - MARINGÁ", "n": "Treinamento Imersão - Maringá", "d": "2027-06-19", "f": "", "o": "ANP", "p": [], "ev": 0, "tr": 1}, {"k": "2027-06-19|FORMATURA MARINGÁ - NOVO TEMPO", "n": "Formatura Maringá - Novo Tempo", "d": "2027-06-19", "f": "", "o": "ANP", "p": ["escola-biblica"], "ev": 0, "tr": 0}, {"k": "2027-06-19|CURSO DE LIDERANÇA MDA", "n": "Curso de Liderança MDA", "d": "2027-06-19", "f": "2027-06-20", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 1}, {"k": "2027-06-19|LANÇAMENTO DA RECOLTA - UMA VOZ EM AÇÃO", "n": "Lançamento da Recolta - uma Voz em Ação", "d": "2027-06-19", "f": "", "o": "ANP", "p": ["ministerio-pessoal"], "ev": 1, "tr": 0}, {"k": "2027-06-20|FORMATURA LONDRINA - NOVO TEMPO", "n": "Formatura Londrina - Novo Tempo", "d": "2027-06-20", "f": "", "o": "ANP", "p": ["escola-biblica"], "ev": 0, "tr": 0}, {"k": "2027-06-23|MISSÃO ALBÂNIA", "n": "Missão Albânia", "d": "2027-06-23", "f": "2027-07-14", "o": "ANP", "p": ["jovens", "ministerio-global", "servico-voluntario"], "ev": 1, "tr": 0}, {"k": "2027-06-24|SEND ME - CABO VERDE", "n": "Send Me - Cabo Verde", "d": "2027-06-24", "f": "2027-07-06", "o": "ANP", "p": ["jovens", "ministerio-global", "servico-voluntario"], "ev": 1, "tr": 0}, {"k": "2027-06-26|13º SÁBADO - TUDO COMEÇA EM CASA", "n": "13º Sábado - Tudo Começa em Casa", "d": "2027-06-26", "f": "", "o": "ANP", "p": ["familia", "escola-sabatina"], "ev": 0, "tr": 0}, {"k": "2027-06-26|DIA DO ANCIONATO", "n": "Dia do Ancionato", "d": "2027-06-26", "f": "", "o": "USB", "p": ["associacao-ministerial"], "ev": 0, "tr": 0}, {"k": "2027-06-27|IV CONCURSO BOM DE BÍBLIA AFAM ONLINE", "n": "IV Concurso Bom de Bíblia AFAM Online", "d": "2027-06-27", "f": "", "o": "DSA", "p": ["associacao-ministerial", "escola-sabatina", "escola-biblica"], "ev": 0, "tr": 1}, {"k": "2027-07-04|TREINAMENTO DE INSTRUTORES - COZINHA SAUDÁVEL MISSIONÁRIA", "n": "Treinamento de Instrutores - Cozinha Saudável Missionária", "d": "2027-07-04", "f": "", "o": "ANP", "p": ["saude"], "ev": 0, "tr": 1}, {"k": "2027-07-23|LAÇAMENTO 40 DIAS DE ORAÇÃO - ONE VOICE", "n": "Lançamento 40 Dias de Oração - OneVoice", "d": "2027-07-23", "f": "", "o": "ANP", "p": ["comunicacao", "associacao-ministerial"], "ev": 1, "tr": 0}, {"k": "2027-07-24|40 DIAS DE ORAÇÃO ONE VOICE", "n": "40 Dias de Oração OneVoice", "d": "2027-07-24", "f": "2027-08-30", "o": "ANP", "p": ["comunicacao", "associacao-ministerial"], "ev": 1, "tr": 0}, {"k": "2027-07-25|IV CONCURSO BOM DE BÍBLIA AFAM ONLINE FINAL", "n": "IV Concurso Bom de Bíblia AFAM Online Final", "d": "2027-07-25", "f": "", "o": "DSA", "p": ["associacao-ministerial", "escola-sabatina", "escola-biblica"], "ev": 0, "tr": 1}, {"k": "2027-07-31|FINAL COPA BÍBLICA - ANP", "n": "Final Copa Bíblica - ANP", "d": "2027-07-31", "f": "", "o": "Educação ANP", "p": ["educacao"], "ev": 0, "tr": 0}, {"k": "2027-08-07|PLANTIO E REVITALIZAÇÃO", "n": "Plantio e Revitalização", "d": "2027-08-07", "f": "2027-08-08", "o": "ANP", "p": ["evangelismo", "ministerio-global", "presidencia"], "ev": 1, "tr": 0}, {"k": "2027-08-07|CURSO DE LIDERANÇA MASTER AVANÇADO DBV", "n": "Curso de Liderança Master Avançado DBV", "d": "2027-08-07", "f": "", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 1}, {"k": "2027-08-07|DIA DA ASA", "n": "Dia da ASA", "d": "2027-08-07", "f": "", "o": "USB", "p": ["ministerio-pessoal", "evangelismo", "adra"], "ev": 0, "tr": 0}, {"k": "2027-08-10|CONCÍLIO PASTORAL", "n": "Concílio Pastoral", "d": "2027-08-10", "f": "2027-08-12", "o": "ANP", "p": ["associacao-ministerial", "presidencia"], "ev": 0, "tr": 1}, {"k": "2027-08-12|INÍCIO DAS ASSINATURAS MANÁ 2027", "n": "Início das Assinaturas Maná 2027", "d": "2027-08-12", "f": "", "o": "ANP", "p": ["publicacoes"], "ev": 0, "tr": 0}, {"k": "2027-08-13|JORNADA DE ORAÇÃO", "n": "Jornada de Oração", "d": "2027-08-13", "f": "2027-08-15", "o": "USB", "p": ["associacao-ministerial"], "ev": 0, "tr": 0}, {"k": "2027-08-14|CONGRESSO MISSIONÁRIO DE LÍDERES - MP, EVANGELISMO, MM, NT E CALEBE", "n": "Congresso Missionário de Líderes - MP, Evangelismo, MM, NT e Calebe", "d": "2027-08-14", "f": "", "o": "ANP", "p": ["jovens", "mulher", "ministerio-pessoal", "evangelismo", "servico-voluntario"], "ev": 1, "tr": 1}, {"k": "2027-08-16|QUEBRANDO O SILÊNCIO", "n": "Quebrando o Silêncio", "d": "2027-08-16", "f": "2027-08-20", "o": "Educação ANP", "p": ["mulher", "adra"], "ev": 0, "tr": 0}, {"k": "2027-08-19|LANÇAMENTO DE MATRÍCULA", "n": "Lançamento de Matrícula", "d": "2027-08-19", "f": "", "o": "Educação ANP", "p": ["educacao"], "ev": 0, "tr": 0}, {"k": "2027-08-21|PROJETO QUEBRANDO O SILÊNCIO", "n": "Projeto Quebrando o Silêncio", "d": "2027-08-21", "f": "", "o": "USB", "p": ["mulher", "adra"], "ev": 0, "tr": 0}, {"k": "2027-08-21|MEGA VIGÍLIA JA", "n": "Mega Vigília JA", "d": "2027-08-21", "f": "", "o": "ANP", "p": ["jovens"], "ev": 0, "tr": 0}, {"k": "2027-08-29|CONCÍLIO DE ANCIONATO E CÔNJUGES", "n": "Concílio de Ancionato e Cônjuges", "d": "2027-08-29", "f": "", "o": "ANP", "p": ["associacao-ministerial"], "ev": 0, "tr": 1}, {"k": "2027-08-31|ENCERRAMENTO DOS 40 DIAS DE ORAÇÃO ONE VOICE", "n": "Encerramento dos 40 Dias de Oração OneVoice", "d": "2027-08-31", "f": "", "o": "ANP", "p": ["comunicacao", "associacao-ministerial"], "ev": 1, "tr": 0}, {"k": "2027-09-04|TRIMESTRAL MCA", "n": "Trimestral MCA", "d": "2027-09-04", "f": "", "o": "ANP", "p": ["crianca", "adolescente"], "ev": 0, "tr": 0}, {"k": "2027-09-08|FORMATURA DAS CLASSES BÍBLICAS", "n": "Formatura das Classes Bíblicas", "d": "2027-09-08", "f": "2027-09-11", "o": "Educação ANP", "p": ["escola-biblica"], "ev": 0, "tr": 0}, {"k": "2027-09-12|DIA D - MANÁ", "n": "Dia D - Maná", "d": "2027-09-12", "f": "", "o": "USB", "p": ["ministerio-pessoal", "evangelismo", "publicacoes"], "ev": 1, "tr": 0}, {"k": "2027-09-12|SEMANA DO LENÇO DBV", "n": "Semana do Lenço DBV", "d": "2027-09-12", "f": "2027-09-17", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 0}, {"k": "2027-09-18|BATISMO DA PRIMAVERA", "n": "Batismo da Primavera", "d": "2027-09-18", "f": "", "o": "ANP", "p": ["evangelismo"], "ev": 1, "tr": 0}, {"k": "2027-09-18|DIA MUNDIAL DOS DESBRAVADORES", "n": "Dia Mundial dos Desbravadores", "d": "2027-09-18", "f": "", "o": "USB", "p": ["desbravadores"], "ev": 0, "tr": 0}, {"k": "2027-09-19|CARAVANA DO REENCONTRO - SC", "n": "Caravana do Reencontro - SC", "d": "2027-09-19", "f": "", "o": "USB", "p": [], "ev": 0, "tr": 1}, {"k": "2027-09-25|13º SÁBADO - TUDO COMEÇA EM CASA", "n": "13º Sábado - Tudo Começa em Casa", "d": "2027-09-25", "f": "", "o": "ANP", "p": ["familia", "escola-sabatina"], "ev": 0, "tr": 0}, {"k": "2027-09-25|Dia do Secretário de Igreja", "n": "Dia do Secretário de Igreja", "d": "2027-09-25", "f": "", "o": "USB", "p": ["secretaria"], "ev": 0, "tr": 0}, {"k": "2027-09-28|MENTORIA ON-LINE LÍDERES DO MIN. FAMÍLIA", "n": "Mentoria On-line Líderes do Min. Família", "d": "2027-09-28", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-10-02|GRANDE VIGÍLIA HOMENS DO REINO - MARINGÁ", "n": "Grande Vigília Homens do Reino - Maringá", "d": "2027-10-02", "f": "", "o": "ANP", "p": ["homem"], "ev": 0, "tr": 0}, {"k": "2027-10-02|SÁBADO DA EDUCAÇÃO", "n": "Sábado da Educação", "d": "2027-10-02", "f": "", "o": "USB", "p": ["educacao"], "ev": 0, "tr": 0}, {"k": "2027-10-03|ENCONTRO DE EMPREENDEDORES, EMPRESÁRIOS E PRODUTORES RURAIS", "n": "Encontro de Empreendedores, Empresários e Produtores Rurais", "d": "2027-10-03", "f": "", "o": "ANP", "p": ["mordomia"], "ev": 0, "tr": 1}, {"k": "2027-10-08|CAMPORI ANP", "n": "Campori ANP", "d": "2027-10-08", "f": "2027-10-12", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 0}, {"k": "2027-10-09|DIAS DA SEMEADURA", "n": "Dias da Semeadura", "d": "2027-10-09", "f": "2027-10-15", "o": "USB", "p": ["ministerio-pessoal", "mordomia"], "ev": 1, "tr": 0}, {"k": "2027-10-09|175 ANOS DA ESCOLA SABATINA", "n": "175 Anos da Escola Sabatina", "d": "2027-10-09", "f": "", "o": "USB", "p": ["escola-sabatina"], "ev": 0, "tr": 0}, {"k": "2027-10-13|TÉRMINO DO MANÁ", "n": "Término do Maná", "d": "2027-10-13", "f": "", "o": "ANP", "p": ["publicacoes"], "ev": 0, "tr": 0}, {"k": "2027-10-15|AVENTURI ANP", "n": "Aventuri ANP", "d": "2027-10-15", "f": "2027-10-17", "o": "ANP", "p": ["desbravadores"], "ev": 0, "tr": 0}, {"k": "2027-10-16|SIMPÓSIO UNIVERSITÁRIOS", "n": "Simpósio Universitários", "d": "2027-10-16", "f": "", "o": "ANP", "p": ["jovens"], "ev": 0, "tr": 1}, {"k": "2027-10-18|SEMANA CRIACIONISTA", "n": "Semana Criacionista", "d": "2027-10-18", "f": "2027-10-22", "o": "Educação ANP", "p": ["educacao"], "ev": 0, "tr": 0}, {"k": "2027-10-22|CONVENÇÃO VIRTUAL DA AFAM", "n": "Convenção Virtual da AFAM", "d": "2027-10-22", "f": "2027-10-23", "o": "DSA", "p": ["associacao-ministerial"], "ev": 0, "tr": 1}, {"k": "2027-10-23|SÁBADO CRIACIONISTA + IMPACTO ESPERANÇA", "n": "Sábado Criacionista + Impacto Esperança", "d": "2027-10-23", "f": "", "o": "Educação ANP", "p": ["evangelismo", "educacao"], "ev": 1, "tr": 0}, {"k": "2027-10-24|CONGRESSO DA MULHER", "n": "Congresso da Mulher", "d": "2027-10-24", "f": "", "o": "ANP", "p": ["mulher"], "ev": 0, "tr": 1}, {"k": "2027-10-30|TÉRMINO DA RECOLTA", "n": "Término da Recolta", "d": "2027-10-30", "f": "", "o": "USB", "p": ["ministerio-pessoal"], "ev": 1, "tr": 0}, {"k": "2027-10-31|ENCONTRO DE CASAIS LÍDERES DO MIN. FAMÍLIA", "n": "Encontro de Casais Líderes do Min. Família", "d": "2027-10-31", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-11-04|FORJA - MINISTÉRIO DOS HOMENS", "n": "Forja - Ministério dos Homens", "d": "2027-11-04", "f": "2027-11-07", "o": "ANP", "p": ["homem"], "ev": 0, "tr": 1}, {"k": "2027-11-06|DIA DO ESPÍRITO DE PROFECIA", "n": "Dia do Espírito de Profecia", "d": "2027-11-06", "f": "", "o": "USB", "p": ["publicacoes"], "ev": 0, "tr": 0}, {"k": "2027-11-06|LANÇAMENTO DO MUTIRÃO DE NATAL", "n": "Lançamento do Mutirão de Natal", "d": "2027-11-06", "f": "", "o": "USB", "p": ["ministerio-pessoal", "adra"], "ev": 1, "tr": 0}, {"k": "2027-11-07|IMERSÃO JOVEM", "n": "Imersão Jovem", "d": "2027-11-07", "f": "", "o": "USB", "p": ["jovens"], "ev": 0, "tr": 1}, {"k": "2027-11-11|Concílio Anual", "n": "Concílio Anual", "d": "2027-11-11", "f": "", "o": "USB", "p": ["presidencia"], "ev": 0, "tr": 1}, {"k": "2027-11-14|CURSO DE NOIVOS - MGÁ", "n": "Curso de Noivos - MGÁ", "d": "2027-11-14", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-11-14|ENCONTRO DE CASAIS DE LÍDERES DO MF", "n": "Encontro de Casais de Líderes do MF", "d": "2027-11-14", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-11-14|FORMATURA CURSO DE LIDERANÇA FEMININA", "n": "Formatura Curso de Liderança Feminina", "d": "2027-11-14", "f": "", "o": "ANP", "p": ["mulher"], "ev": 0, "tr": 1}, {"k": "2027-11-20|Ordenação de Pastores", "n": "Ordenação de Pastores", "d": "2027-11-20", "f": "", "o": "ANP", "p": ["presidencia"], "ev": 0, "tr": 0}, {"k": "2027-11-22|MUTIRÃO DE NATAL - UNIDADES", "n": "Mutirão de Natal - Unidades", "d": "2027-11-22", "f": "2027-12-01", "o": "Educação ANP", "p": ["adra"], "ev": 1, "tr": 0}, {"k": "2027-11-27|TRIMESTRAL MCA - LONDRINA", "n": "Trimestral MCA - Londrina", "d": "2027-11-27", "f": "", "o": "ANP", "p": ["crianca", "adolescente"], "ev": 0, "tr": 0}, {"k": "2027-11-28|TRIMESTRAL MCA - MARINGÁ", "n": "Trimestral MCA - Maringá", "d": "2027-11-28", "f": "", "o": "ANP", "p": ["crianca", "adolescente"], "ev": 0, "tr": 0}, {"k": "2027-12-04|CELEBRA TEEN", "n": "Celebra Teen", "d": "2027-12-04", "f": "2027-12-05", "o": "ANP", "p": ["adolescente"], "ev": 0, "tr": 0}, {"k": "2027-12-04|DIA DO MISSIONÁRIO VOLUNTÁRIO", "n": "Dia do Missionário Voluntário", "d": "2027-12-04", "f": "", "o": "USB", "p": ["ministerio-global", "servico-voluntario"], "ev": 0, "tr": 0}, {"k": "2027-12-06|CONCÍLIO DE LÍDERES ESTUDANTES", "n": "Concílio de Líderes Estudantes", "d": "2027-12-06", "f": "2027-12-08", "o": "USB", "p": ["jovens", "publicacoes"], "ev": 0, "tr": 1}, {"k": "2027-12-07|MENTORIA ON-LINE LÍDERES DO MIN. FAMÍLIA", "n": "Mentoria On-line Líderes do Min. Família", "d": "2027-12-07", "f": "", "o": "ANP", "p": ["familia"], "ev": 0, "tr": 1}, {"k": "2027-12-18|13º SÁBADO - TUDO COMEÇA EM CASA (ANTECIPADO)", "n": "13º Sábado - Tudo Começa em Casa (antecipado)", "d": "2027-12-18", "f": "", "o": "ANP", "p": ["familia", "escola-sabatina"], "ev": 0, "tr": 0}, {"k": "2027-12-18|MUTIRÃO DE NATAL", "n": "Mutirão de Natal", "d": "2027-12-18", "f": "", "o": "USB", "p": ["ministerio-pessoal", "adra"], "ev": 1, "tr": 0}];
/* Fonte: Itinerário ANP 1º Semestre 2027 */
const FEM = new Set(["Cláudia Graepp","Ludmila Reis","Vanessa Otaviano"]);
const LIDER = {"homem":"Edinaldo Juarez","visitacao":"Edinaldo Juarez","presidencia":"Walter Teixeira","secretaria":"Wesley Reis","tesouraria":"Ronei Pereira","associacao-ministerial":"Edinaldo Juarez","familia":"Edinaldo Juarez","comunicacao":"Jederson Zukovski","jovens":"Jederson Zukovski","musica":"Jederson Zukovski",
 "desbravadores":"Luiz Fernando","crianca":"Cláudia Graepp","adolescente":"Cláudia Graepp","educacao":"Vanessa Otaviano","liberdade-religiosa":"Vanessa Otaviano",
 "escola-sabatina":"Wellington Graepp","ministerio-pessoal":"Wellington Graepp","evangelismo":"Antônio Carrafa","ministerio-global":"Antônio Carrafa",
 "mordomia":"Ewert Guzman","saude":"Ewert Guzman","mulher":"Ludmila Reis","publicacoes":"Allysson Santiago","escola-biblica":"Antonio Carlos Maurici"};
const E = (nome, data, fim, desc) => ({nome, data, fim: fim || "", desc: desc || ""});
const CAL = {
 "associacao-ministerial":[E("Retiro Espiritual","2027-02-06"),E("OneVoice27 · ANP","2027-02-20")],
 "familia":[E("Final de Semana da Família","2027-06-11","2027-06-13")],
 "comunicacao":[E("OneVoice27 · ANP","2027-02-20"),E("Encontro de Comunicadores","2027-03-13"),E("GAiN DSA","2027-05-14","2027-05-16")],
 "jovens":[E("Start Calebe e Semana Santa","2027-01-16"),E("Acamps de Carnaval","2027-02-05","2027-02-10"),E("Concílio de Distritais JA","2027-02-19","2027-02-21"),E("Treinamento OYM","2027-03-02","2027-03-06"),E("Semana Santa","2027-03-20","2027-03-27")],
 "musica":[E("Encontro de Grupos Musicais","2027-04-17")],
 "desbravadores":[E("Campori DSA","2027-01-05","2027-01-10"),E("Concílio de Coordenadores MDA","2027-01-30","2027-01-31"),E("Convenção MDA","2027-02-27","2027-02-28"),E("Treinamento da Diretoria MDA","2027-03-06","2027-03-07"),E("Dia Mundial dos Aventureiros","2027-05-15")],
 "crianca":[E("Missão Calebe","2027-01-30"),E("Encontro de Líderes MC (distritais e coordenadoras)","2027-02-13"),E("Dia da Criança e do Aventureiro","2027-05-15")],
 "adolescente":[E("Encontro de Líderes MA (distritais e coordenadores)","2027-03-13")],
 "escola-sabatina":[E("Encontro de Distritais da Secretaria da ES","2027-02-13"),E("Encontro de Professores da ES","2027-05-22","2027-05-23")],
 "ministerio-pessoal":[E("Encontro de Distritais de Evangelismo, MP e Novo Tempo","2027-03-13","2027-03-14"),E("Dia de Semeadura","2027-05-01"),E("Lançamento da Recolta","2027-06-19")],
 "evangelismo":[E("Start Calebe e Semana Santa","2027-01-16"),E("Colheita Calebe","2027-01-23","2027-01-30"),E("Encontro de Distritais de Evangelismo, MP e Novo Tempo","2027-03-13","2027-03-14"),E("Semana Santa","2027-03-20","2027-03-27"),E("Escola de Evangelismo · USB","2027-05-22")],
 "ministerio-global":[E("Plantio e Revitalização de Igrejas","2027-04-03","2027-04-04")],
 "mordomia":[E("Festa das Primícias · USB","2027-05-08")],
 "mulher":[E("Encontro de Líderes e Distritais","2027-02-13"),E("10 Dias de Oração","2027-02-27"),E("Dia da Igreja Acolhedora","2027-04-17"),E("Sábado Missionário da MA","2027-06-05")],
 "publicacoes":[E("Campanha de Estudantes","2027-01-02","2027-01-30")],
 "escola-biblica":[E("Encontro de Distritais de Evangelismo, MP e Novo Tempo","2027-03-13","2027-03-14"),E("Formaturas Novo Tempo","2027-06-19")]
};
const VIS = {
 "associacao-ministerial":[{data:"2027-03-13",local:"Rosário do Ivaí · Pregação"}],
 "familia":[{data:"2027-03-13",local:"Rosário do Ivaí · Pregação"}],
 "homem":[{data:"2027-03-13",local:"Rosário do Ivaí · Pregação"}],
 "visitacao":[{data:"2027-03-13",local:"Rosário do Ivaí · Pregação"}],
 "escola-biblica":[{data:"2027-04-10",local:"Ivaiporã · Pregação e treinamento"}]
};
/* ======================= */

const I = {
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7"/><path d="M18 14.3c2 .7 3.5 2.6 3.5 5.7"/>',
 mega:'<path d="M3 10v4h4l8 5V5L7 10H3z"/><path d="M18.5 9a4 4 0 0 1 0 6"/>',
 book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
 flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 .3 2 1.2 3 2.5 3 0-3-1-5 0-8z"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
 heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
 home:'<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
 music:'<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
 phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
 coins:'<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
 care:'<path d="M3 14h4l5 3h4a2 2 0 0 0 0-4h-3"/><path d="M7 14v6"/><path d="M15 10s-3-1.8-3-4a1.8 1.8 0 0 1 3-1.2A1.8 1.8 0 0 1 18 6c0 2.2-3 4-3 4z"/>',
 pulse:'<path d="M3 12h4l2-5 4 10 2-5h6"/>',
 scale:'<path d="M12 4v16M8 20h8M5 7h14"/><path d="M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z"/>',
 books:'<path d="M4 4h4v16H4zM9 4h4v16H9z"/><path d="M14.5 6l3.4-.9 3.4 13-3.4.9z"/>',
 cap:'<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
 balloon:'<path d="M12 3a5 5 0 0 1 5 5c0 3.5-3 6-5 6s-5-2.5-5-6a5 5 0 0 1 5-5z"/><path d="M12 14l-1 2h2zM12 16c0 2-2 3-1 5"/>',
 smile:'<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0"/><path d="M9 9.5h.01M15 9.5h.01"/>',
 globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/>',
 cross:'<path d="M12 3v18M7 8h10"/>',
 hand:'<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-6 7-2.5 0-4-1.2-5.5-3.5L3.8 15a1.5 1.5 0 0 1 2.5-1.6L8 16"/>',
 plus:'<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
 x:'<path d="M18 6L6 18M6 6l12 12"/>',
 cast:'<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M10 9l4 2-4 2z"/>',
 add:'<path d="M12 5v14M5 12h14"/>',
 check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 pin:'<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>'
};
const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const depIc = d => MODO === "logos" && LOGOS[d[0]] ? `<span class="i m-logo"><img src="${LOGOS[d[0]]}" alt=""></span>`
  : MODO === "igreja" ? `<span class="i m-ig"><svg aria-hidden="true"><use href="#emb"/></svg></span>` : `<span class="i">${ic(d[1])}</span>`;

const D = [
 ["presidencia","cross","Presidência",[]],
 ["secretaria","book","Secretaria",[]],
 ["tesouraria","coins","Tesouraria",[]],
 ["adra","care","ADRA",["Núcleo ADRA / ação social ativa nas igrejas","Campanhas de arrecadação e doação","Atendimento a famílias em vulnerabilidade","Parcerias com a comunidade e o poder público"]],
 ["associacao-ministerial","cross","Associação Ministerial",["Plano pastoral do trimestre","Anciãos treinados e acompanhados","Visitação pastoral sistemática","Cuidado da família pastoral"]],
 ["comunicacao","phone","Comunicação",["Equipe de comunicação em cada igreja","Redes sociais das igrejas atualizadas","Cobertura dos eventos do distrito","Ações do OneVoice27 no distrito"]],
 ["desbravadores","compass","Desbravadores",["Clubes ativos e regularizados","Diretoria treinada","Investiduras e classes em dia","Participação nos eventos da Associação"]],
 ["educacao","cap","Educação",["Divulgação da escola adventista","Matrículas e bolsas para 2027","Parceria igreja-escola","Capelania escolar"]],
 ["escola-sabatina","book","Escola Sabatina",["Unidades de ação organizadas","Classe de professores semanal","Escola Sabatina Missionária","Frequência e relatórios da ES"]],
 ["evangelismo","mega","Evangelismo",["Série evangelística no trimestre","Meta de batismos do distrito definida","Instrutores bíblicos preparados","Interessados acompanhados até o batismo"]],
 ["liberdade-religiosa","scale","Liberdade Religiosa",["Diretores de LR nomeados","Orientação sobre o sábado no trabalho e na escola","Relacionamento com autoridades","Programação de Liberdade Religiosa"]],
 ["crianca","balloon","Ministério da Criança",["Classes infantis estruturadas","Projeto missionário infantil","Professores treinados","Segurança e proteção da criança"]],
 ["familia","home","Ministério da Família",["Semana da Família","Encontro de casais","Cuidado e aconselhamento de famílias","Culto familiar incentivado"]],
 ["mulher","heart","Ministério da Mulher",["Pequenos grupos de mulheres","Dia de Oração e encontros","Projeto Quebrando o Silêncio","Discipulado de novas irmãs"]],
 ["musica","music","Ministério da Música",["Ministérios de louvor organizados","Treinamento de músicos","Coral ou quarteto no distrito","Música nos eventos evangelísticos"]],
 ["visitacao","home","Ministério da Visitação",[]],
 ["adolescente","smile","Ministério do Adolescente",["Classe de adolescentes ativa","Programação para adolescentes","Discipulado de adolescentes","Líderes de adolescentes nomeados"]],
 ["homem","users","Ministério do Homem",[]],
 ["jovens","flame","Ministério Jovem",["Sociedade JA ativa em cada igreja","Semana de Oração Jovem","Pequenos grupos de jovens","Projetos missionários (Missão Calebe)"]],
 ["ministerio-pessoal","users","Ministério Pessoal",["Pequenos Grupos ativos em todas as igrejas","Duplas missionárias formadas","Estudos bíblicos em andamento e registrados","Classe bíblica funcionando"]],
 ["escola-biblica","cast","Escola Bíblica · Novo Tempo",["Interessados da Escola Bíblica acompanhados","Instrutores bíblicos treinados","Formaturas Novo Tempo no distrito","Integração com o evangelismo"]],
 ["ministerio-global","globe","Ministério Global",["Novos grupos e plantio de igrejas","Locais sem presença adventista mapeados","Missionários voluntários apoiados","Presença em novas áreas"]],
 ["mordomia","coins","Mordomia Cristã",["Fidelidade e plano de oferta promessa","Semana de Mordomia","Ensino sobre dízimos e ofertas","Saúde financeira das famílias"]],
 ["publicacoes","books","Publicações",["Livro missionário do ano distribuído","Colportores no distrito","Assinaturas de revistas","Feira do livro"]],
 ["saude","pulse","Saúde",["Feira ou expo saúde","Palestras de saúde nas igrejas","Projeto de vida saudável","Saúde como porta de evangelismo"]],
 ["servico-voluntario","hand","Serviço Voluntário",["Voluntários cadastrados no distrito","Projetos de voluntariado no trimestre","Missão Calebe e outras frentes","Reconhecimento dos voluntários"]],

];
const A_F = [["exp","Expectativas",""],["pri","Prioridades",""],["met","Metas",""],["ori","Orientações",""],["sug","Sugestões",""],["dir","Direcionamentos",""]];
const V_F = [["obj","Objetivo da visita"],["enc","O que espera encontrar"],["prep","O que preparar antes"],["ativ","Atividades conosco"],["nec","Necessidades"],["out","Outras orientações"]];
const D_F = "Ideias, projetos, conselhos, necessidades…";
const Q = {exp:["Apoio pastoral","Engajamento","Relatórios"],pri:["Discipulado","Treinamento","Missão"],met:["Batismos","Participação","Novos líderes"],
 ori:["Organização","Comunicação","Visitação"],sug:["Projetos","Parcerias","Eventos"],dir:["Plano ANP","OneVoice27","Integração"],
 obj:["Pregação","Treinamento","Visitação"],enc:["Liderança","Igreja","Dados"],prep:["Agenda","Local","Divulgação"],
 ativ:["Reunião","Capacitação","Culto"],nec:["Hospedagem","Transporte","Recursos"],out:["Horário","Contato","Materiais"],
 ev:["Presença","Organização","Divulgação"],d:["Ideia","Projeto","Necessidade"]};
const qk = () => "";
const apath = p => p === "d" ? "dAnx" : p === "pdm" ? "pdmAnx" : /^sel\./.test(p) ? "selAnx." + p.slice(4) : /^pdmSel\./.test(p) ? "pdmSelAnx." + p.slice(7) : p.replace(/\.[^.]+$/, ".anx");
const MIC = '<svg class="ic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>';
const audW = p => `<div class="audw"><button type="button" class="mic" data-rec="${p}">${MIC}<span>Gravar áudio</span></button><span class="audh">até 5 min</span></div><div class="anxL" data-ab="${p}"></div>`;
const fld = (key, path, label, v, ph, rows) => `${qk(key, path)}<label class="f">${label}</label>${ta(path, v, ph, rows)}${audW(apath(path))}`;
const SECS = [["id","Você"],["a","Alinhamento"],["b","Visitas"],["c","Calendário"],["d","Juntos"]];

const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const LS = {get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}}, set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const fd = s => s ? s.split("-").reverse().slice(0,2).join("/") : "data a definir";
const fr = (a, z) => !a ? "data a confirmar no calendário ANP" : z ? `${fd(a)} a ${fd(z)}` : fd(a);
let cur = null, st = null, tSave = 0, lastTxt = "";

if (FOTO && location.hash !== "#dev" && location.hash !== "#rca") { $("#av").innerHTML = ""; $("#av").style.backgroundImage = `url("${FOTO}")`; }

function badge(id){ const s = LS.get("pe27v3:"+id); return s ? (s.enviado ? `<em class="bd ok2">${ic("check")}Enviado</em>` : "") : ""; }
function grid(f = "") {
  const n = norm(f);
  $("#grid").innerHTML = D.filter(d => norm(d[2]).includes(n))
    .map((d, n) => `<button type="button" class="dep" style="--n:${n}" data-id="${d[0]}">${depIc(d)}${esc(d[2])}${badge(d[0])}</button>`).join("")
    || `<p class="empty">Nada encontrado. Use “Outro departamento”.</p>`;
}
/* ===== Palco: controla qual etapa ocupa a tela (abertura → login → entrada → app) =====
   abertura: animação OneVoice27 · login: tela de entrada · entrada: animação após o login · app: ambiente (App, Dev ou RCA).
   Cada etapa é exclusiva: as outras ficam invisíveis, nada vaza por trás. */
const Palco = {
  get atual() { return document.documentElement.dataset.etapa || "app"; },
  ir(e) { const h = document.documentElement; if (h.dataset.etapa === e) return; const antes = h.dataset.etapa;
    if (e === "app" && antes && antes !== "app" && antes !== "abertura") this.cortina(); /* da abertura direto ao app (já logado): a própria abertura esmaece e revela o painel, sem cortina roxa por cima */ h.dataset.etapa = e; if (e === "app") window.scrollTo(0, 0); },
  /* Cortina: troca de etapa sem misturar telas. Cobre tudo de roxo-escuro, espera as imagens do carrossel e só então revela o app. */
  cortina() { let c = document.getElementById("cortina"); if (!c) { c = document.createElement("div"); c.id = "cortina"; c.className = "nasce"; document.body.append(c); void c.offsetWidth; } c.classList.remove("sai", "nasce");
    const imgs = [...document.querySelectorAll("#pDst img")].slice(0, 4).map(i => i.complete ? Promise.resolve() : (i.decode ? i.decode().catch(() => {}) : Promise.resolve()));
    const abre = () => { c.classList.add("sai"); setTimeout(() => c.remove(), 550); };
    /* só abre quando: a abertura/entrada já saíram por completo, o fundo do app voltou ao normal e o carrossel tem as imagens prontas */
    const telasSairam = () => new Promise(r => { const t0 = Date.now(), v = () => (!document.getElementById("abertura") && !document.getElementById("entrada") && !document.documentElement.classList.contains("escuro")) || Date.now() - t0 > 1800 ? r() : setTimeout(v, 40); v(); });
    const fotos = Promise.race([Promise.all(imgs), new Promise(r => setTimeout(r, 1200))]);
    Promise.all([telasSairam(), fotos]).then(() => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(abre)), 120)); },
  decidir() { if (document.getElementById("abertura") && !document.getElementById("abertura").classList.contains("sai")) return this.ir("abertura");
    if (document.getElementById("entrada") && !document.getElementById("entrada").classList.contains("sai")) return this.ir("entrada");
    const lk = document.getElementById("vLock"); if (lk && !lk.hidden) return this.ir("login");
    const algum = ["vPainel", "vRca", "vEquipe", "vHome", "vForm", "vDone", "vAgenda", "vPlano"].some(id => { const v = document.getElementById(id); return v && !v.hidden; });
    this.ir(algum ? "app" : "carregando"); }
};
window.addEventListener("abertura-fim", () => setTimeout(() => Palco.decidir(), 0));
function show(v) { for (const id of ["vHome","vForm","vDone","vPainel","vLock","vAgenda","vPlano","vRca","vEquipe"]) $("#"+id).hidden = id !== v; if (v === "vPainel") setTimeout(() => window.dispatchEvent(new Event("painel")), 0); if (Palco.atual !== "abertura" && Palco.atual !== "entrada") setTimeout(() => Palco.decidir(), 0);
  const np = v === "vPainel" || v === "vAgenda" || v === "vPlano" || v === "vLock" || v === "vRca" || v === "vEquipe"; document.body.classList.toggle("np", np); $("#bPainel").classList.toggle("on", np); window.scrollTo({top: v === "vHome" || v === "vPainel" || v === "vRca" || v === "vEquipe" ? 0 : $(".hero").offsetHeight - 8}); }

function fresh(id) {
  const idt = {nome:"",cargo:"",fone:"",depNome:""};
  if (!idt.nome && LIDER[id]) idt.nome = LIDER[id];
  return { id: idt,
    a: {exp:"",pri:"",met:"",ori:"",sug:"",dir:""},
    vis: (VIS[id] || []).map(v => ({data:v.data||"",local:v.local||"",fixo:true,obj:"",enc:"",prep:"",ativ:"",nec:"",out:""})),
    ev: FRENTES.filter(f => f.deps.includes(TODOS) || f.deps.includes(id)).map(e => ({nome:e.nome,data:e.data||"",fim:e.fim||"",desc:e.desc||"",frente:true,fixo:true,exp:""})),
    sel: {}, extra: [],
    d: "", enviado: false };
}
const ta = (p, v, ph, rows = 1) => `<textarea maxlength="400" data-p="${p}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`;

function render() {
  const d = cur, s = st;
  const outro = d[0] === "outro" ? `<label class="f" for="dn">Nome do departamento</label><input class="t" id="dn" data-p="id.depNome" value="${esc(s.id.depNome)}">` : "";
  const chips = "";
  const vis = s.vis.length ? s.vis.map((v, i) => `<article class="sub-card">
      <header>${ic("pin")}<b>Visita prevista</b></header>
      ${v.fixo ? `<p class="fix">${esc(fd(v.data))} · ${esc(v.local)}</p>` :
      `<div class="row2"><div><label class="f">Data</label><input class="t" type="date" min="2027-01-01" max="2027-12-31" data-p="vis.${i}.data" value="${esc(v.data)}"></div>
       <div><label class="f">Local</label><input class="t" data-p="vis.${i}.local" value="${esc(v.local)}" placeholder="Igreja ou local"></div></div>`}
      ${oneBox(`vis.${i}.txt`, v.txt || "", "Objetivo da visita, o que espera encontrar, o que preparar antes, atividades, necessidades e a programação pronta…", `vis.${i}.anx`)}
    </article>`).join("") : `<p class="pend">${ic("cal")}<span>Sem visita ao distrito no itinerário. Tem alguma prevista?</span></p>`;
  const PEN = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>', LIX = '<svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>';
  const ev = s.ev.length ? s.ev.map((e, i) => `<article class="sub-card">
      <header>${ic(e.frente ? "mega" : "cal")}<b>${esc(e.nome || "Nova frente")}</b><span class="eva"><button type="button" class="evb" data-eved="${i}" aria-label="${e.fixo ? "Editar" : "Concluir edição"}">${e.fixo ? PEN : ic("check")}</button><button type="button" class="evb del" data-evrm="${i}" aria-label="Excluir">${LIX}</button></span></header>
      ${e.fixo ? `<p class="fix">${esc(fr(e.data, e.fim))}${e.desc ? " · " + esc(e.desc) : ""}</p>` :
      `<label class="f">Nome</label><input class="t" data-p="ev.${i}.nome" value="${esc(e.nome)}" placeholder="Nome da frente ou evento">
       <div class="row2"><div><label class="f">Início</label><input class="t" type="date" min="2027-01-01" max="2027-12-31" data-p="ev.${i}.data" value="${esc(e.data)}"></div>
       <div><label class="f">Fim</label><input class="t" type="date" min="2027-01-01" max="2027-12-31" data-p="ev.${i}.fim" value="${esc(e.fim || "")}"></div></div>
       <label class="f">Descrição</label>${ta(`ev.${i}.desc`, e.desc || "", "Opcional")}`}
      ${fld("ev", `ev.${i}.exp`, "O que você espera do distrito?", e.exp, "")}
    </article>`).join("") : "";

  const pdm = true ? `<section class="card rv" id="s-p"><div class="step"><b>PDM</b> Plano de Desenvolvimento Ministerial</div>
    <p class="pdmc">Entendo que os <b>12 cartões abaixo</b> resumem as prioridades e os compromissos pastorais do Plano de Desenvolvimento Ministerial. Reconheço cada um deles e estou disposto a cumpri-los no meu ministério.</p>
    <div class="sl" id="sl">${PDM.map(([t, l], i) => `<button type="button" class="sli" data-pd="${i}" aria-pressed="${i in s.pdmSel}"><span class="n">${i+1}</span><span class="ok">${ic("check")}</span><b>${t}</b><span class="l">${l}</span></button>`).join("")}</div>
    <div class="slc"><button type="button" class="sb" data-sl="-1" aria-label="Anterior">${ic("x").replace(I.x,'<path d="M15 6l-6 6 6 6"/>')}</button><button type="button" class="sb" data-sl="1" aria-label="Próximo">${ic("x").replace(I.x,'<path d="M9 6l6 6-6 6"/>')}</button></div>
    <label class="f" for="pdq">Quais são as 3 prioridades mais importantes para a atuação do Pr. Eduardo em 2027?</label>
    <p class="hint">Toque para marcar até 3.</p>
    <div id="pdl"></div>
    <label class="f">Quer acrescentar algo além dessas 12 competências?</label>
    ${oneBox("pdm", s.pdm || "", "Escreva aqui o que mais você espera do Pr. Eduardo além dessas competências: prioridades, orientações, sugestões…", "pdmAnx")}
  </section>` : "";
  $("#form").innerHTML = pdm + `
  ${LIDER[d[0]] ? "" : `<section class="card rv" id="s-id"><div class="step"><b>✎</b> Seu nome</div>
    <input class="t" id="nm" data-p="id.nome" autocomplete="name" value="${esc(s.id.nome)}" placeholder="Nome do líder do departamento" aria-label="Nome do líder">
  </section>`}
  <section class="card rv" id="s-a"><div class="step"><b>1</b> Alinhamento estratégico</div>${chips}
    ${oneBox("a.txt", s.a.txt || "", "Escreva aqui suas expectativas, prioridades, metas, orientações, sugestões e direcionamentos para o distrito em 2027…", "anx")}
  </section>
  ${s.vis.length ? `<section class="card rv" id="s-b"><div class="step"><b>2</b> Sua visita ao Distrito de Ivaiporã</div>${vis}</section>` : ""}
  <section class="card rv" id="s-c"><div class="step"><b>${s.vis.length ? 3 : 2}</b> Frentes de evangelismo 2027</div>${ev}<button type="button" class="addb" data-add="ev">${ic("plus")}Adicionar frente</button></section>
  <section class="card rv" id="s-d"><div class="step"><b>${s.vis.length ? 4 : 3}</b> Construindo juntos</div>
    <p class="apoio">Sua experiência fortalece nosso trabalho.</p>
    ${qk("d", "d")}${ta("d", s.d, D_F, 3)}${audW("dAnx")}
  </section>`;
  agenda(); extras(); pdl(); anx(); progress(); fx();
  const sl = $("#sl"); if (sl) { const up = () => { const a = sl.scrollLeft <= 4, z = sl.scrollLeft + sl.clientWidth >= sl.scrollWidth - 4;
    document.querySelectorAll("#s-p [data-sl]").forEach(b => b.disabled = b.dataset.sl === "-1" ? a : z); }; sl.addEventListener("scroll", up, {passive:true}); up(); }
}
let fl = "dep";
const PH = {exp:"O que você espera do distrito em 2027…",pri:"O que não pode ficar de fora…",met:"Números ou resultados esperados…",ori:"Como o trabalho deve ser feito…",sug:"Ideias práticas para o distrito…",dir:"Linhas de ação do departamento…",
 obj:"Objetivo principal da visita…",enc:"O que espera encontrar no distrito…",prep:"O que podemos preparar antes…",ativ:"Atividades que quer fazer conosco…",nec:"Necessidades para a ocasião…",out:"Outras orientações…",prog:"Cole aqui a programação ou o roteiro pronto…"};
const clip = '<svg class="ic" viewBox="0 0 24 24"><path d="M21 11.5l-8.6 8.6a5 5 0 0 1-7.1-7.1l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.9-7.9"/></svg>';
function tabBox(base, F, o, up) { const k0 = F[0][0];
  return `<div class="tb"><div class="tbt">${F.map(([k, l], i) => `<button type="button" class="tbc${(o[k] || "").trim() ? " ok" : ""}" data-tab="${k}" aria-pressed="${i === 0}">${l}</button>`).join("")}</div>
    <textarea maxlength="400" data-p="${base}.${k0}" data-base="${base}" rows="3" placeholder="${PH[k0] || ""}">${esc(o[k0] || "")}</textarea>
    <div class="tbf"><span class="tbh">Escreva em cada tema</span><label class="clip">${clip}Anexar<input type="file" data-up="${up}" accept="application/pdf,image/*" multiple></label></div>
    <div class="anxL" data-ab="${up}"></div></div>`; }
function oneBox(path, v, ph, up) {
  return `<div class="tb"><textarea maxlength="400" data-p="${path}" rows="5" placeholder="${ph}">${esc(v)}</textarea>
    <div class="tbf"><span class="tbh">Anexe seu arquivo com a direção por aqui · <i data-cnt>${(v || "").length}</i>/400</span><span class="tbb"><button type="button" class="clip mic" data-rec="${up}">${MIC}<span>Áudio</span></button><label class="clip">${clip}Anexar<input type="file" data-up="${up}" accept="application/pdf,image/*" multiple></label></span></div>
    <div class="anxL" data-ab="${up}"></div></div>`; }
function getP(p) { const k = p.split("."); let o = st; while (k.length) o = o == null ? o : o[k.shift()]; return o; }
function getA(p, s0) { const k = p.split("."); let o = s0 || st; while (k.length > 1) { const x = k.shift(); o[x] = o[x] || {}; o = o[x]; } o[k[0]] = o[k[0]] || []; return o[k[0]]; }
function upW(p) { return `<div class="anxL" data-ab="${p}"></div><label class="add upl"><input type="file" data-up="${p}" accept="application/pdf,image/*" multiple>${ic("add")}Adicionar foto ou PDF</label>`; }
const anN = a => typeof a === "string" ? a : a.n;
const durA = a => a.d ? Math.floor(a.d / 60) + ":" + String(a.d % 60).padStart(2, "0") : "";
function anx() { const fo = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.axn ? [document.activeElement.dataset.axn, document.activeElement.selectionStart] : null;
  anx0(); if (fo) { const el = document.querySelector(`[data-axn="${fo[0]}"]`); if (el) { el.focus(); try { el.setSelectionRange(fo[1], fo[1]); } catch (x) {} } } }
function anx0() { document.querySelectorAll("#form [data-ab]").forEach(box => { const p = box.dataset.ab, A = getA(p);
  box.innerHTML = A.map((a, i) => { const n = anN(a), stt = typeof a === "string" ? "" : a.err ? `<span class="st bad">Falhou</span>` : !a.k ? `<span class="st">Enviando ${a.up || 0}%</span>` : `<span class="st">${ic("check")}</span>`;
    const au = typeof a === "object" && /^audio\//.test(a.t || "");
    if (au) return `<div class="ax aud"><span class="ai eq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span><span class="an"><input class="axn" data-axn="${p}|${i}" maxlength="60" placeholder="Dar um nome ao áudio" value="${esc(a.titulo || "")}" aria-label="Nome do áudio"><small>Áudio${durA(a) ? " · " + durA(a) : ""}</small></span>${stt}<button type="button" class="rm" data-rma="${p}|${i}" aria-label="Remover áudio">${ic("x")}</button></div>`;
    return `<div class="ax"><span class="ai">${ic(/\.pdf$/i.test(n) ? "book" : "cal")}</span><span class="an">${esc(n)}</span>${stt}<button type="button" class="rm" data-rma="${p}|${i}" aria-label="Remover anexo">${ic("x")}</button></div>`; }).join(""); }); }
function todosAnx(s) { const L = [], put = (A, b) => (A || []).forEach(a => L.push([a, b]));
  put(s.anx, "alinhamento"); (s.vis || []).forEach((v, i) => put(v.anx, "visita:" + i)); (s.ev || []).forEach(e => put(e.anx, "frente:" + e.nome));
  Object.entries(s.selAnx || {}).forEach(([i, A]) => put(A, "agenda:" + i)); (s.extra || []).forEach((x, i) => put(x.anx, "outra:" + i));
  put(s.pdmAnx, "pdm"); Object.entries(s.pdmSelAnx || {}).forEach(([i, A]) => put(A, "pdm:" + i)); put(s.dAnx, "juntos"); return L; }
const allAnx = s => todosAnx(s).map(([a]) => typeof a === "object" && /^audio\//.test(a.t || "") ? "Áudio: " + (a.titulo || a.n) : anN(a));
const anxObjs = s => todosAnx(s).filter(([a]) => typeof a === "object" && a.k).map(([a, b]) => ({...a, bloco: b}));
const subindo = s => todosAnx(s).some(([a]) => typeof a === "object" && !a.k && !a.err) || !!REC;
async function subir(p, files, extra) {
  const id = cur[0], so = st, A = getA(p, so); so.tok = so.tok || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
  await Promise.all([...files].map(async f => {
    if (f.size > 20 * 1024 * 1024) { alert(`"${f.name}" passa de 20 MB. Envie um arquivo menor.`); return; }
    const it = {n: f.name, t: f.type || "", s: f.size, k: "", up: 0, ...(extra || {})}; A.push(it); anx();
    const safe = f.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\w.\-]+/g, "_").slice(-80);
    const key = `anexos/${id}/${so.tok}/${p.replace(/\./g, "-")}/${Date.now()}-${safe}`;
    try {
      await uploadData({path: key, data: f, options: {contentType: f.type || undefined,
        onProgress: ({transferredBytes, totalBytes}) => { it.up = totalBytes ? Math.round(transferredBytes / totalBytes * 100) : 0; if (st === so) anx(); }}}).result;
      it.k = key; it.up = 100;
    } catch (e) { console.error(e); it.err = 1; }
    if (st === so) { anx(); save(true); } else LS.set("pe27v3:" + id, so);
  }));
}
function pdl() {
  const box = $("#pdl"); if (!box) return;
  const ks = Object.keys(st.pdmSel).map(Number).sort((a, z) => a - z);
  box.innerHTML = ks.map(i => `<div class="pdr"><span class="pdc"><i>${i+1}</i>${PDM[i][0]}<button type="button" data-pdx="${i}" aria-label="Remover ${PDM[i][0]}">${ic("x")}</button></span></div>`).join(""); anx();
  box.querySelectorAll("textarea").forEach(grow);
  document.querySelectorAll("#sl .sli").forEach(el => el.setAttribute("aria-pressed", el.dataset.pd in st.pdmSel));
  pds();
}
function pds() {
  const q = norm(($("#pdq") || {}).value || "").trim(), box = $("#pds"); if (!box) return;
  const m = q ? PDM.map((p, i) => [p, i]).filter(([p, i]) => !(i in st.pdmSel) && norm(p[0]).startsWith(q)) : [];
  box.innerHTML = m.map(([p, i]) => `<button type="button" class="chip" data-pda="${i}">${ic("add")}${p[0]}</button>`).join("");
}
function pdToggle(i, on) { if (on === undefined) on = !(i in st.pdmSel);
  if (on && !(i in st.pdmSel) && Object.keys(st.pdmSel).length >= 3) { aviso("Você já marcou 3. Desmarque uma para trocar."); return; } if (on) st.pdmSel[i] = st.pdmSel[i] || ""; else delete st.pdmSel[i]; pdl(); progress(); save(true); }
const MES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const dd = s => { const [y,m,d] = s.split("-"); return `${+d} ${MES[+m-1]}`; };
const row = (e, i) => { const on = i in st.sel;
  return `<div class="ar${on ? " on" : ""}"><button type="button" class="arh" data-k="${i}"><span class="dt">${dd(e.d)}${e.f ? `<i>a ${dd(e.f)}</i>` : ""}</span><span class="nm">${esc(e.n)}</span><span class="pk">${on ? ic("check") : ic("add")}</span></button>
    ${on ? `<div class="ab">${fld("ev", "sel." + i, "O que você espera do distrito e do pastor?", st.sel[i], "")}</div>` : ""}</div>`; };
function agenda() {
  const box = $("#alist"); if (!box) return;
  const q = norm(($("#aq") || {}).value || "").trim(), id = cur[0];
  const sel = Object.keys(st.sel).map(Number).sort((x, y) => AG[x].d.localeCompare(AG[y].d));
  let list = AG.map((e, i) => [e, i]).filter(([e, i]) => !(i in st.sel));
  list = q ? list.filter(([e]) => norm(e.n).includes(q)) : list.filter(([e]) => fl === "dep" ? e.p.includes(id) : fl === "ev" ? e.ev : e.tr);
  const more = list.length > 12 && !box.dataset.all; const shown = more ? list.slice(0, 12) : list;
  box.innerHTML = (sel.length ? `<p class="lbl">Suas escolhas</p>${sel.map(i => row(AG[i], i)).join("")}<p class="lbl">${q ? "Resultados" : "Mais atividades"}</p>` : "")
    + (shown.length ? shown.map(([e, i]) => row(e, i)).join("") : `<p class="empty">Nada encontrado. Use “Outra atividade”.</p>`)
    + (more ? `<button type="button" class="ghost sm" data-more="1">Ver mais ${list.length - 12}</button>` : "");
  box.querySelectorAll("textarea").forEach(grow); anx();
}
function extras() {
  const box = $("#extras"); if (!box) return;
  box.innerHTML = st.extra.map((x, i) => `<article class="sub-card"><header>${ic("cal")}<b>Outra atividade</b><button type="button" class="rm" data-rmx="${i}" aria-label="Remover">${ic("x")}</button></header>
    <div class="row2"><div><label class="f">Atividade</label><input class="t" data-p="extra.${i}.nome" value="${esc(x.nome)}" placeholder="Nome"></div>
    <div><label class="f">Data</label><input class="t" type="date" min="2027-01-01" max="2027-12-31" data-p="extra.${i}.data" value="${esc(x.data)}"></div></div>
    ${fld("ev", `extra.${i}.exp`, "O que você espera do distrito?", x.exp, "")}</article>`).join("");
  box.querySelectorAll("textarea").forEach(grow); anx();
}
function grow(t){ t.style.height = "auto"; t.style.height = t.scrollHeight + 2 + "px"; }
const io = "IntersectionObserver" in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), {threshold:.08}) : null;
function fx(){ document.querySelectorAll("#form textarea").forEach(grow);
  requestAnimationFrame(() => document.querySelectorAll("#form .rv").forEach(c => { if (!io || c.getBoundingClientRect().top < innerHeight) c.classList.add("in"); else io.observe(c); })); }


/* ===== Gravador de áudio (até 5 min por gravação) ===== */
let REC = null;
const MAXS = 300, fmt = t => Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
const recMime = () => { if (!window.MediaRecorder) return ""; for (const m of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"]) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m; return ""; };
function recUI() { document.querySelectorAll("#form [data-rec]").forEach(b => { const on = REC && b.dataset.rec === REC.p, lab = b.querySelector("span");
  b.classList.toggle("on", !!on); b.disabled = !!REC && !on;
  if (lab) lab.textContent = on ? (b.classList.contains("clip") ? `Parar ${fmt(REC.t)}` : `Parar · ${fmt(REC.t)} / 5:00`) : b.classList.contains("clip") ? "Áudio" : "Gravar áudio"; }); }
function recFallback(p) { const i = document.createElement("input"); i.type = "file"; i.accept = "audio/*"; i.setAttribute("capture", "");
  i.onchange = () => { if (i.files.length) subir(p, [...i.files]); }; i.click(); }
async function recStart(p) {
  if (REC) return recStop();
  const mime = recMime();
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !mime) {
    alert("Este navegador não grava áudio direto. Escolha um áudio já gravado (ex.: Gravador/Memos de Voz) ou abra o link no Safari ou no Chrome."); return recFallback(p); }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); }
  catch (e) { alert("Permita o uso do microfone para gravar. Se abriu pelo WhatsApp, toque em ⋯ e abra no Safari ou no Chrome."); return; }
  const mr = new MediaRecorder(stream, {mimeType: mime}), parts = [];
  REC = {p, mr, stream, t: 0, so: st, id: cur[0]};
  mr.ondataavailable = e => { if (e.data && e.data.size) parts.push(e.data); };
  mr.onstop = () => { const r = REC; REC = null; clearInterval(r.iv); r.stream.getTracks().forEach(t => t.stop()); recUI();
    if (!parts.length) return; const tp = (mime.split(";")[0]), ext = tp === "audio/mp4" ? "m4a" : tp === "audio/ogg" ? "ogg" : "webm";
    const d = new Date(), nm = `audio-${d.toISOString().slice(0, 10)}-${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}${String(d.getSeconds()).padStart(2, "0")}.${ext}`;
    const f = new File([new Blob(parts, {type: tp})], nm, {type: tp});
    if (st === r.so) subir(r.p, [f], {d: r.t}); };
  mr.start(1000);
  REC.iv = setInterval(() => { if (!REC) return; REC.t++; if (REC.t >= MAXS) recStop(); else recUI(); }, 1000);
  recUI();
}
function recStop() { if (REC && REC.mr.state !== "inactive") REC.mr.stop(); }
const filled = o => Object.values(o).some(v => typeof v === "string" && v.trim());
function done() {
  const s = st;
  return { id: !!s.id.nome.trim(), a: filled(s.a) || Object.keys(s.pdmSel || {}).length > 0, b: s.vis.some(v => ["txt","obj","enc","prep","ativ","nec","out"].some(k => (v[k] || "").trim())),
    c: s.ev.some(e => e.exp.trim()), d: !!s.d.trim() };
}
function progress() {
  const ok = done(); if (!st.vis.length) delete ok.b;
  const n = Object.values(ok).filter(Boolean).length;
  $("#pBar").style.width = (n / Object.keys(ok).length * 100) + "%";
  $("#saved").dataset.n = n;
}

function setP(p, v) { const k = p.split("."); let o = st; while (k.length > 1) o = o[k.shift()]; o[k[0]] = v; }
function save(now) {
  clearTimeout(tSave);
  const go = () => { LS.set("pe27v3:" + cur[0], st); $("#saved").textContent = "Salvo automaticamente"; };
  if (now) go(); else { $("#saved").textContent = "Salvando…"; tSave = setTimeout(go, 500); }
}

function open(id) { recStop();
  const d = D.find(x => x[0] === id); if (!d) return;
  const vi = LS.get("pe27intro:" + id), lsSt = LS.get("pe27v3:" + id);
  $("#fIntro").hidden = !!(vi || (lsSt && lsSt.enviado)); $("#iNome").textContent = (LIDER[id] || "líder").split(" ")[0]; $("#iDep").textContent = d[2];
  cur = d; st = LS.get("pe27v3:" + id) || fresh(id); st.pdmSel = st.pdmSel || {}; if (LIDER[id]) st.id.nome = LIDER[id];
  const fi = $("#fIcon"), tmp = document.createElement("div"); tmp.innerHTML = depIc(d); const sp = tmp.firstElementChild;
  fi.className = sp.className; fi.innerHTML = sp.innerHTML;
  const fot = LIDER[id] && FOTOS[LIDER[id]];
  if (fot) { fi.className = "i m-foto"; fi.innerHTML = ""; const im = new Image(); im.src = fot; im.alt = LIDER[id]; fi.append(im); }
  $("#fDep").textContent = d[2];
  const art = /^(Desbravadores)/.test(d[2]) ? "dos" : /^(Publicações)/.test(d[2]) ? "das" : /^(Ministério|Evangelismo|Serviço)/.test(d[2]) ? "do" : "da";
  $("#tDep").textContent = art + " " + d[2]; $("#sDep").textContent = d[2];
  const nmL = LIDER[id] || "líder do departamento"; document.querySelectorAll(".tNome").forEach(x => x.textContent = nmL);
  $("#fTitle").innerHTML = `O que você espera do <b>Pr. Eduardo</b> no Distrito de Ivaiporã em 2027?`;
  if (LIDER[id]) { const s = document.createElement("span"); s.className = "ld"; s.textContent = LIDER[id]; $("#fDep").append(s); }
   $("#tOk").checked = false; $("#bSend").disabled = true;
  $("#err").hidden = true; $("#saved").textContent = st.enviado ? "Enviado · pode editar e reenviar" : "";
  render(); show("vForm"); document.querySelectorAll("#form textarea").forEach(grow);
  if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
}
function home() { if (location.hash === "#dev" || location.hash === "#rca" || location.hash === "#equipe") { abrirPainel(); return; } recStop(); cur = null; history.replaceState(null, "", location.pathname + location.search); grid($("#q").value); show("vHome"); }

function texto() {
  const s = st, dep = cur[0] === "outro" ? (s.id.depNome.trim() || "Outro") : cur[2], L = [];
  const add = (t, v) => { if (v && v.trim()) L.push(`_${t}:_ ${v.trim()}`); };
  L.push("*PLANEJAMENTO 2027 · DISTRITO DE IVAIPORÃ*", "Pr. Eduardo Montanha · ANP", "",
    `*Departamento:* ${dep}${LIDER[cur[0]] ? " (" + LIDER[cur[0]] + ")" : ""}`, `*Nome:* ${s.id.nome.trim()}`, "",
    "*A · ALINHAMENTO ESTRATÉGICO 2027*");
  const n0 = L.length; if ((s.a.txt || "").trim()) L.push(s.a.txt.trim()); A_F.forEach(([k, l]) => add(l, s.a[k])); if (L.length === n0) L.push("(sem respostas)");
  const vs = s.vis.filter(v => v.data || v.local || (v.txt || "").trim() || V_F.some(([k]) => v[k].trim()) || (v.prog || "").trim() || (v.anx || []).length);
  if (vs.length) L.push("", "*B · VISITA AO DISTRITO*");
  vs.forEach((v, i) => { L.push(`▸ Visita ${i+1}: ${fd(v.data)} · ${v.local || "local a definir"}`); if ((v.txt || "").trim()) L.push(v.txt.trim()); V_F.forEach(([k, l]) => add(l.replace("?", ""), v[k])); add("Programação pronta", v.prog || ""); if ((v.anx || []).length) L.push("_Anexos da visita:_ " + v.anx.map(anN).join(", ")); });
  L.push("", "*FRENTES DE EVANGELISMO 2027*");
  const es = s.ev.filter(e => e.nome.trim() || e.exp.trim());
  if (!es.length) L.push("(nenhum evento informado)");
  es.forEach(e => { L.push(`▸ ${e.nome || "Evento"} · ${fr(e.data, e.fim)}`); add("Descrição", e.desc); add("Expectativas e orientações", e.exp); });
  const ag = Object.entries(s.sel || {}).filter(([i, v]) => v.trim()).sort((x, y) => AG[x[0]].d.localeCompare(AG[y[0]].d));
  const ex = (s.extra || []).filter(x => x.nome.trim() || x.exp.trim());
  if (ag.length || ex.length) {
    L.push("", "*AGENDA ANP 2027*");
    ag.forEach(([i, v]) => { const e = AG[i]; L.push(`▸ ${e.n} · ${fr(e.d, e.f)}`); add("Expectativas", v); });
    ex.forEach(x => { L.push(`▸ ${x.nome || "Atividade"} · ${fr(x.data)}`); add("Expectativas", x.exp); });
  }
  const pk = Object.keys(s.pdmSel || {}).map(Number).sort((a, z) => a - z);
  if (pk.length) { L.push("", "*FOCOS DO PLANO DE DESENVOLVIMENTO MINISTERIAL*"); pk.forEach(i => L.push(`• ${PDM[i][0]}${s.pdmSel[i].trim() ? " — " + s.pdmSel[i].trim() : ""}`)); }
  if ((s.pdm || "").trim()) L.push("", "*ALÉM DO PLANO DE DESENVOLVIMENTO MINISTERIAL*", s.pdm.trim());
  L.push("", "*CONSTRUINDO JUNTOS*", s.d.trim() || "(sem contribuições)");
  if (allAnx(s).length) L.push("", "*ANEXOS*", ...allAnx(s).map(n => "• " + n));
  const qd = new Date(s.termo || Date.now());
  L.push("", "*TERMO DE ALINHAMENTO 2027*", `Confirmado por ${s.id.nome.trim()} em ${qd.toLocaleDateString("pt-BR")} às ${qd.toLocaleTimeString("pt-BR", {hour:"2-digit", minute:"2-digit"})}.`,
    `Eu, ${s.id.nome.trim()}, responsável pela área de ${dep}, e o Pr. Eduardo Montanha, do Distrito de Ivaiporã, construímos juntos este alinhamento para 2027. Confirmo que estas contribuições expressam as orientações do meu departamento. Este termo é firmado pelas duas partes: pelo departamento, ao enviar, e pelo Pr. Eduardo, ao recebê-lo, assumindo o compromisso de trabalharmos alinhados ao longo do ano.`);
  return L.join("\n");
}

async function copiar(btn) {
  const t = btn.textContent;
  try { await navigator.clipboard.writeText(lastTxt || texto()); btn.textContent = "Copiado"; }
  catch (e) { btn.textContent = "Selecione o texto abaixo e copie"; }
  setTimeout(() => btn.textContent = t, 1800);
}

$("#grid").addEventListener("click", e => { const b = e.target.closest(".dep"); if (b) open(b.dataset.id); });
$("#q").addEventListener("input", e => grid(e.target.value));
$("#bBack").addEventListener("click", home);
function confirmRm(k){ if (k.dataset.c) return true; k.dataset.c = 1; k.querySelector(".pk").textContent = "Remover?"; setTimeout(() => { delete k.dataset.c; }, 2500); return false; }
$("#form").addEventListener("input", e => { const t = e.target; if (t.tagName === "TEXTAREA") { const c = t.closest(".tb")?.querySelector("[data-cnt]"); if (c) c.textContent = t.value.length; }
  if (t.dataset.base) setTimeout(() => { const c = t.closest(".tb").querySelector(".tbc[aria-pressed=true]"); c && c.classList.toggle("ok", !!t.value.trim()); }); if (t.id === "nm") document.querySelectorAll(".tNome").forEach(x => x.textContent = t.value.trim() || "líder do departamento"); if (t.id === "aq") { $("#alist").dataset.all = ""; agenda(); return; } if (t.id === "pdq") { pds(); return; } if (t.tagName === "TEXTAREA") grow(t); if (!t.dataset.p) return; setP(t.dataset.p, t.value); progress(); save(); });
$("#form").addEventListener("change", e => { const t = e.target;
  if (t.dataset.axn) { const [p, i] = t.dataset.axn.split("|"), A = getA(p); if (A[+i]) { A[+i].titulo = t.value; save(true); } return; }
  if (t.dataset.up) { const fs = [...t.files]; t.value = ""; subir(t.dataset.up, fs); return; } if (t.dataset.p) { setP(t.dataset.p, t.value); progress(); save(); } });
$("#form").addEventListener("click", e => {
  const rc = e.target.closest("[data-rec]"); if (rc) { if (REC && REC.p === rc.dataset.rec) recStop(); else recStart(rc.dataset.rec); return; }
  const tb = e.target.closest("[data-tab]");
  if (tb) { const box = tb.closest(".tb"), t = box.querySelector("textarea"), k = tb.dataset.tab;
    t.dataset.p = t.dataset.base + "." + k; t.value = getP(t.dataset.p) || ""; t.placeholder = PH[k] || ""; grow(t);
    box.querySelectorAll(".tbc").forEach(c => c.setAttribute("aria-pressed", c === tb)); t.focus(); return; }
  const ra = e.target.closest("[data-rma]"); if (ra) { const [p, i] = ra.dataset.rma.split("|"); getA(p).splice(+i, 1); anx(); save(true); return; }
  const pd = e.target.closest("[data-pd]"); if (pd) { pdToggle(+pd.dataset.pd); return; }
  const pa = e.target.closest("[data-pda]"); if (pa) { $("#pdq").value = ""; pdToggle(+pa.dataset.pda, true); document.querySelector(`#pdl textarea[data-p="pdmSel.${pa.dataset.pda}"]`)?.focus(); return; }
  const px = e.target.closest("[data-pdx]"); if (px) { pdToggle(+px.dataset.pdx, false); return; }
  const sb = e.target.closest("[data-sl]");
  if (sb) { const sl = $("#sl"); sl.scrollBy({left: +sb.dataset.sl * (sl.firstElementChild.offsetWidth + 10), behavior: "smooth"}); return; }
  const k = e.target.closest("[data-k]");
  if (k) { const i = +k.dataset.k; if (i in st.sel) { if (!st.sel[i].trim() || confirmRm(k)) delete st.sel[i]; } else st.sel[i] = ""; agenda(); progress(); save(true);
    if (i in st.sel) document.querySelector(`#alist textarea[data-p="sel.${i}"]`)?.focus(); return; }
  const f = e.target.closest("[data-f]");
  if (f) { fl = f.dataset.f; $("#aq").value = ""; $("#alist").dataset.all = ""; document.querySelectorAll("#flt .chip").forEach(c => c.setAttribute("aria-pressed", c === f)); agenda(); return; }
  if (e.target.closest("[data-more]")) { $("#alist").dataset.all = "1"; agenda(); return; }
  if (e.target.closest("[data-x]")) { st.extra.push({nome:"",data:"",exp:""}); extras(); save(true); $("#extras .sub-card:last-child input")?.focus(); return; }
  const rx = e.target.closest("[data-rmx]");
  if (rx) { st.extra.splice(+rx.dataset.rmx, 1); extras(); progress(); save(true); return; }
  const q = e.target.closest("[data-q]");
  if (q) { const t = document.querySelector(`#form textarea[data-p="${q.dataset.q}"]`); if (!t) return;
    const v = t.value.replace(/\s+$/, ""); t.value = (v ? v + "\n" : "") + q.dataset.t + ": ";
    setP(q.dataset.q, t.value); grow(t); progress(); save(); t.focus(); t.setSelectionRange(t.value.length, t.value.length); return; }
  const c = e.target.closest("[data-chip]");
  if (c) { const v = st.a.exp.trim(); st.a.exp = (v ? v + "\n" : "") + "• " + c.dataset.chip; render(); save(true); return; }
  const a = e.target.closest("[data-add]");
  if (a) { if (a.dataset.add === "vis") st.vis.push({data:"",local:"",obj:"",enc:"",prep:"",ativ:"",nec:"",out:""}); else st.ev.push({nome:"",data:"",fim:"",desc:"",exp:"",frente:true,fixo:false});
    render(); save(true); const list = document.querySelectorAll(`#s-${a.dataset.add === "vis" ? "b" : "c"} .sub-card`); list[list.length-1]?.scrollIntoView({behavior:"smooth",block:"center"}); return; }
  const ed = e.target.closest("[data-eved]");
  if (ed) { const x = st.ev[+ed.dataset.eved]; if (x) { if (!x.fixo && !(x.nome || "").trim()) x.nome = "Nova frente"; x.fixo = !x.fixo; render(); save(true); } return; }
  const er = e.target.closest("[data-evrm]");
  if (er) { if (!er.dataset.c) { er.dataset.c = 1; er.classList.add("conf"); aviso("Toque de novo para excluir"); setTimeout(() => { if (er.isConnected) { delete er.dataset.c; er.classList.remove("conf"); } }, 2500); return; }
    st.ev.splice(+er.dataset.evrm, 1); render(); save(true); aviso("Frente excluída"); return; }
  const r = e.target.closest("[data-rm]");
  if (r) { st[r.dataset.rm].splice(+r.dataset.i, 1); render(); save(true); }
});

$("#tOk").addEventListener("change", e => { $("#bSend").disabled = !e.target.checked; });
$("#bSend").addEventListener("click", async () => {
  const bt = $("#bSend"), er = m => { $("#err").textContent = m; $("#err").hidden = false; };
  if (!$("#tOk").checked) return er("Marque o termo de alinhamento para enviar.");
  if (!st.id.nome.trim()) { er("Escreva o nome do líder para enviar."); document.getElementById("nm")?.focus(); return; }
  if (REC) return er("Pare a gravação de áudio antes de enviar.");
  if (subindo(st)) return er("Aguarde os anexos terminarem de enviar.");
  $("#err").hidden = true; const t0 = bt.innerHTML; bt.disabled = true; bt.textContent = "Enviando…";
  const em = new Date().toISOString(), so = {...st, termo: em, enviadoEm: em};
  const prevSt = st; st = so; const txt = texto(); st = prevSt;
  try {
    const r = await client.models.Resposta.create({departamentoId: cur[0], departamento: cur[2], liderNome: st.id.nome.trim(), texto: txt,
      dados: JSON.stringify(so), anexos: JSON.stringify(anxObjs(so)), enviadoEm: em}, {authMode: "identityPool"});
    const errs = (r && r.errors) || [];
    if (errs.length && !errs.every(x => /not authorized to access/i.test(x.message || ""))) throw new Error(errs.map(x => x.message).join("; "));
  } catch (e) { console.error(e); bt.disabled = false; bt.innerHTML = t0; return er("Não foi possível enviar agora. Verifique a internet e tente de novo."); }
  st.enviado = true; st.termo = em; st.enviadoEm = em; save(true); lastTxt = txt;
  bt.disabled = false; bt.innerHTML = t0;
  $("#dPrev").textContent = lastTxt.replace(/\*/g, "").replace(/_([^_]+):_/g, "$1:");
  show("vDone");
});
$("#dEdit").addEventListener("click", () => open(cur[0]));
$("#dOther").addEventListener("click", home);

const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
if (!calm) {
  $("#grid").addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const b = e.target.closest(".dep"); if (!b) return; const r = b.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    b.style.transform = `perspective(500px) rotateX(${-y*14}deg) rotateY(${x*14}deg) translateZ(6px)`; b.style.boxShadow = `${-x*10}px ${8 - y*6}px 22px rgba(11,22,48,.16)`; });
  $("#grid").addEventListener("pointerout", e => { const b = e.target.closest(".dep"); if (b && !b.contains(e.relatedTarget)) { b.style.transform = ""; b.style.boxShadow = ""; } });
  const fl = $("#fl"), hero = $(".hero");
  if (false) hero.addEventListener("pointermove", e => { const r = hero.getBoundingClientRect(); fl.style.setProperty("--px", ((e.clientX - r.left)/r.width - .5) * -18 + "px"); fl.style.setProperty("--py", ((e.clientY - r.top)/r.height - .5) * -12 + "px"); });
}
/* ===== Painel do pastor: login AWS (Cognito) + respostas do banco + anexos do S3 ===== */
let PR = {}, NENV = {}, TODAS = {}, pSel = null, OWN = false, lkModo = "entrar", lkEmail = "";
const lkErr = m => { $("#lkErr").textContent = m; $("#lkErr").hidden = !m; };
function lkSet(modo, msg) {
  lkModo = modo; lkErr("");
  const T = {entrar: [DEV ? "Ambiente Dev" : RCA ? "Ambiente RCA" : "", "Entrar"], criar: ["Primeiro acesso", "Criar minha conta"], codigo: ["Confirme seu e-mail", "Confirmar"],
    esqueci: ["Recuperar senha", "Enviar código"], nova: ["Nova senha", "Salvar nova senha"], trocar: ["Crie sua senha", "Salvar e entrar"]}[modo];
  $("#lkT").textContent = T[0]; $("#lkGo").textContent = T[1]; $("#lkT").hidden = !T[0];
  $("#lkMsg").hidden = false; $("#lkMsg").textContent = msg || (modo === "entrar" ? (RCA ? "Exclusivo da associação" : DEV ? "Exclusivo dev da associação" : "") : modo === "criar" ? (RCA ? "Crie a conta do RCA com um e-mail exclusivo para esta função." : DEV ? "Crie a conta do desenvolvedor com um e-mail diferente do painel." : "Crie o acesso do painel com seu e-mail e uma senha.") : "");
  $("#lkMsg").hidden = !$("#lkMsg").textContent;
  $("#lkEW").hidden = modo === "codigo" || modo === "nova" || modo === "trocar";
  $("#lkSW").hidden = modo === "codigo" || modo === "esqueci";
  $("#lkSL").textContent = modo === "nova" || modo === "trocar" ? "Nova senha" : "Senha";
  $("#lkS").dataset.ac = modo === "entrar" ? "current-password" : "new-password"; if (document.activeElement === $("#lkS")) $("#lkS").autocomplete = $("#lkS").dataset.ac;
  $("#lkCW").hidden = !(modo === "codigo" || modo === "nova");
  $("#lkH").hidden = !(modo === "criar" || modo === "nova" || modo === "trocar");
  $("#lkNew").hidden = modo !== "entrar" && modo !== "codigo"; $("#lkNew").textContent = modo === "codigo" ? "Voltar para entrar" : "Primeiro acesso: criar minha conta";
  $("#lkForgot").hidden = modo !== "entrar" && modo !== "codigo" && modo !== "nova";
  $("#lkForgot").textContent = modo === "codigo" || modo === "nova" ? "Reenviar código" : "Esqueci minha senha";
}
/* O preenchimento automático de senha do iPhone só liga quando a pessoa toca no campo (não salta sozinho sobre a abertura) */
["lkE", "lkS"].forEach(id => { const el = document.getElementById(id); if (!el) return;
  el.addEventListener("focus", () => { el.autocomplete = el.dataset.ac || "on"; }); el.addEventListener("blur", () => { setTimeout(() => { if (document.activeElement !== el) el.autocomplete = "off"; }, 400); }); });
function trava() { const ab = document.getElementById("abertura");
  if (ab && !ab.classList.contains("sai")) { window.addEventListener("abertura-fim", () => trava(), {once: true}); return; }
  lkSet("entrar"); show("vLock"); if (location.hash !== HASH) history.replaceState(null, "", HASH); }
const DEV = location.hash === "#dev", RCA = location.hash === "#rca", EQUIPE = location.hash === "#equipe";
const AMB = DEV ? "dev" : RCA ? "rca" : EQUIPE ? "equipe" : "painel";
const AMB_NOME = DEV ? "Ambiente do Desenvolvedor" : RCA ? "RCA · Controle de Acessos" : EQUIPE ? "Área da Equipe" : "";
if (RCA) { const w = document.querySelector(".who"); if (w) { w.querySelector(".pre").textContent = "Ambiente"; w.querySelector("h1").textContent = "RCA";
    w.querySelector(".role").textContent = "Regularização e Controle de Acessos"; const ig = w.querySelector(".ig"); if (ig) ig.remove(); }
  const av = $("#av"); if (av) { av.classList.add("avdev"); av.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.4-4.6"/></svg>'; }
  document.title = "RCA · Regularização e Controle de Acessos"; }
if (EQUIPE) { const w = document.querySelector(".who"); if (w) { w.querySelector(".pre").textContent = "Área da"; w.querySelector("h1").textContent = "Equipe";
    w.querySelector(".role").textContent = "Planejamento 2027"; const ig = w.querySelector(".ig"); if (ig) ig.remove(); }
  const av = $("#av"); if (av) { av.classList.add("avdev"); av.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3.5 19.5c.5-3 2.8-5 5.5-5s5 2 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.3c2.6-.4 4.6 1.4 5 4.2"/></svg>'; }
  document.title = "Área da Equipe · Planejamento 2027"; }
if (DEV) { const w = document.querySelector(".who"); if (w) { w.querySelector(".pre").textContent = "Ambiente do"; w.querySelector("h1").textContent = "Desenvolvedor";
    w.querySelector(".role").textContent = "Edição do app"; const ig = w.querySelector(".ig"); if (ig) ig.remove(); }
  const av = $("#av"); if (av) { av.classList.add("avdev"); av.innerHTML = '<svg class="ic" viewBox="0 0 24 24"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>'; }
  document.title = "Ambiente do Desenvolvedor · Planejamento 2027"; }
const HASH = DEV ? "#dev" : RCA ? "#rca" : EQUIPE ? "#equipe" : "#painel";
const comPrazo = (p, ms = 20000) => Promise.race([p, new Promise((_, n) => setTimeout(() => n(Object.assign(new Error("prazo"), {name: "Prazo"})), ms))]);
async function ehAdmin(forcar) {
  try { const s = await fetchAuthSession({forceRefresh: !!forcar}); const g = (s.tokens && s.tokens.accessToken.payload["cognito:groups"]) || [];
    return g.includes(DEV ? "DEV" : RCA ? "RCA" : "ADMIN") ? "sim" : s.tokens ? "nao" : ""; } catch (e) { return ""; }
}
/* Animação de entrada no ambiente depois do login (OneVoice27) */
function entradaAnim() { if (document.getElementById("entrada")) return; const e = document.createElement("div"); e.id = "entrada";
  e.innerHTML = `<div class="en"><div class="anel"><img src="/destaques/onevoice/ov-emblema.png" alt=""></div><b>Entrando</b><small>${esc(AMB_NOME || "Distrito de " + (typeof MEU_DIST !== "undefined" ? MEU_DIST : "Ivaiporã"))}</small></div>`;
  document.body.append(e); Palco.ir("entrada"); const t0 = Date.now();
  return () => setTimeout(() => { e.classList.add("sai"); setTimeout(() => { Palco.decidir(); e.remove(); }, 420); }, Math.max(0, 1050 - (Date.now() - t0))); }
async function entrarPainel(forcar) {
  const doLogin = !$("#vLock").hidden;
  if (EQUIPE) return entrarEquipe(doLogin);
  let a = await ehAdmin(forcar);
  if (a === "nao") { await new Promise(r => setTimeout(r, 900)); a = (await ehAdmin(true)) || a; } // o acesso pode ter acabado de ser liberado no servidor
  const fimEntrada = a === "sim" && doLogin ? entradaAnim() : null; if (fimEntrada) setTimeout(fimEntrada, 0);
  if (a === "sim" && RCA) { show("vRca"); if (location.hash !== HASH) history.replaceState(null, "", HASH); rcaCarregar(); lyAtualizar(true); return true; }
  if (a === "sim") { OWN = true; show("vPainel"); if (location.hash !== HASH) history.replaceState(null, "", HASH); if (DEV) { $("#pInfo").textContent = "Ambiente do Desenvolvedor"; painel(); } else await carregar(); return true; }
  if (a === "nao" && !DEV && !RCA) return entrarEquipe(doLogin); // não é o dono do painel: entra no modo pastor se o RCA autorizou
  if (a === "nao") { await signOut().catch(() => {}); lkSet("entrar", DEV ? "Esta conta não é do Ambiente do Desenvolvedor." : RCA ? "Esta conta não é do RCA." : "Esta conta não tem acesso ao painel."); }
  return false;
}
/* Área da Equipe (#equipe): quem o RCA autorizou cria a própria conta e entra. Revogado, vencido ou não autorizado não entra. */
let EQ = null;
async function entrarEquipe(doLogin) {
  try { const s = await fetchAuthSession(); if (!s.tokens) return false; } catch (e) { return false; }
  let d = null;
  try { if (!client.queries || !client.queries.meuAcesso) throw new Error("ainda instalando");
    const r = await comPrazo(client.queries.meuAcesso({}, {authMode: "userPool"})); if (r.errors && r.errors.length) throw new Error(r.errors[0].message); d = js(r.data) || {}; }
  catch (e) { console.error(e); await signOut().catch(() => {}); lkSet("entrar", "Não foi possível conferir seu acesso agora. Tente de novo em alguns minutos."); return false; }
  if (d.status !== "ativo") { await signOut().catch(() => {});
    lkSet("entrar", d.status === "revogado" ? "Seu acesso foi revogado pelo RCA." : d.status === "vencido" ? "Seu acesso venceu. Peça ao RCA para renovar." : "Este e-mail ainda não foi autorizado pelo RCA."); return false; }
  EQ = d; const fim = doLogin ? entradaAnim() : null; if (fim) setTimeout(fim, 0);
  modoEquipe(); if (location.hash !== HASH) history.replaceState(null, "", HASH); lyAtualizar(true); valCarregar(); return true; }
/* Painel "pastor One" para quem o RCA autorizou: mesmo painel, com o nome da pessoa no topo e só os blocos liberados.
   Blocos com dados particulares do Pr. Eduardo (Meu Alvo, Meu Planejamento, Acordo de desempenho) nunca aparecem aqui. */
function modoEquipe() { const d = EQ, B = Array.isArray(d.blocos) && d.blocos.length ? d.blocos : PRESET_EQ[d.funcao] || TODOS_EQ;
  document.body.classList.add("eqm");
  const w = document.querySelector(".who"); if (w) { w.querySelector(".pre").textContent = d.funcao || "Equipe"; w.querySelector("h1").textContent = d.nome || d.email; w.querySelector(".role").textContent = d.area ? (/distrito/i.test(d.area) ? d.area : "Distrito de " + d.area) : "Planejamento 2027"; const ig = w.querySelector(".ig"); if (ig) ig.remove(); }
  const av = $("#av"); if (av) { av.classList.add("avdev", "avin"); av.textContent = (d.nome || d.email || "?").replace(/^(pr\.?|pra\.?|pastor[a]?)\s+/i, "").split(/\s+/).slice(0, 2).map(x => x[0] || "").join("").toUpperCase(); }
  const ar = (d.area || "").replace(/^distrito de\s+/i, "").trim(), dist = ar && DISTRITOS.find(x => normL(x[0]) === normL(ar));
  MEU_DIST = dist ? dist[0] : ar || ""; // nunca cai no distrito do Pr. Eduardo por engano
  if (dist && w) w.querySelector(".role").textContent = "Distrito de " + dist[0];
  ["alvoSec", "mpSec", "acdSec", "pDet", "pRef"].forEach(id => { const e = document.getElementById(id); if (e) e.hidden = true; });
  BLOCOS_EQ.forEach(([k, , id]) => { const e = document.getElementById(id); if (e) e.hidden = !B.includes(k); });
  const pb = $("#pBlocos"); if (pb && !pb.dataset.eq) { pb.dataset.eq = 1; pb.before($("#eqOi")); ["valSec", "eqSisSec"].forEach(id => { const e = document.getElementById(id); if (e) pb.append(e); }); }
  OWN = false; show("vPainel"); eqRender(); painel(); $("#pInfo").textContent = "Área da Equipe"; }
function eqRender() { if (!EQ) return; const v = EQ.validade ? EQ.validade.split("-").reverse().join("/") : "";
  $("#eqOi").innerHTML = `<b>Olá, ${esc((EQ.nome || EQ.email || "").split(" ")[0] || "bem-vindo")}!</b><small>${esc(EQ.email || "")}</small><dl class="eqd">${EQ.funcao ? `<div><dt>Função</dt><dd>${esc(EQ.funcao)}</dd></div>` : ""}${EQ.area ? `<div><dt>Área</dt><dd>${esc(EQ.area)}</dd></div>` : ""}${v ? `<div><dt>Válido até</dt><dd>${v}</dd></div>` : ""}</dl>`; eqSis(); }
function eqSis() { const box = $("#eqSisV"); if (!box) return;
  box.innerHTML = !ACEITE ? `<div class="trava">🔒 Para abrir os sistemas oficiais, valide seu acesso no bloco <b>Termo LGPD</b>: aceite o termo e confirme o código do e-mail.</div>`
    : SISTEMAS.length ? `<p class="hint">Entre com o seu próprio login, no site oficial.</p><div class="sis">${SISTEMAS.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener"><i>${esc((x.nome || "?").slice(0, 2).toUpperCase())}</i>${esc(x.nome)}</a>`).join("")}</div>`
    : `<p class="hint">Nenhum sistema oficial cadastrado pelo RCA ainda.</p>`; }
$("#eqOut")?.addEventListener("click", async () => { await signOut().catch(() => {}); EQ = null; ACEITE = null; trava(); });
async function abrirPainel() { if (!(await entrarPainel())) trava(); }
async function pedirCodigoDeSenha(email) {
  lkEmail = email;
  const result = await comPrazo(resetPassword({username: email}));
  if (result.nextStep.resetPasswordStep === "CONFIRM_RESET_PASSWORD_WITH_CODE") {
    $("#lkC").value = "";
    $("#lkS").value = "";
    lkSet("nova", "Confira seu e-mail e a caixa de spam. Digite o código e a nova senha.");
  } else {
    lkSet("entrar", "A recuperação foi concluída. Entre com sua senha.");
  }
}
$("#lkF").addEventListener("submit", async e => {
  e.preventDefault(); lkErr("");
  const em = $("#lkE").value.trim().toLowerCase(), pw = $("#lkS").value, cd = $("#lkC").value.trim(), bt = $("#lkGo"), t0 = bt.textContent;
  if (!$("#lkEW").hidden && !/^\S+@\S+\.\S+$/.test(em)) return lkErr("Digite um e-mail válido.");
  if (!$("#lkSW").hidden && pw.length < 8) return lkErr("A senha precisa ter pelo menos 8 caracteres.");
  if (!$("#lkCW").hidden && !cd) return lkErr("Digite o código que chegou no seu e-mail.");
  bt.disabled = true; bt.textContent = "Aguarde…";
  try {
    if (lkModo === "entrar") {
      lkEmail = em; await signOut().catch(() => {});
      const r = await comPrazo(signIn({username: em, password: pw, options: {clientMetadata: {amb: AMB}}}));
      if (r.nextStep && r.nextStep.signInStep === "CONFIRM_SIGN_UP") { $("#lkSave").value = pw; await resendSignUpCode({username: em}).catch(() => {}); lkSet("codigo", "Falta confirmar o e-mail. Enviamos um código novo para " + em + "."); return; }
      if (r.nextStep?.signInStep === "RESET_PASSWORD") { await pedirCodigoDeSenha(em); return; }
      if (r.nextStep?.signInStep === "CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED") { $("#lkS").value = ""; lkSet("trocar", "Senha provisória aceita. Agora crie a sua senha: só você vai saber. Seus dados continuam todos aqui."); return; }
      if (!(await entrarPainel(true))) return;
    } else if (lkModo === "criar") {
      lkEmail = em; $("#lkSave").value = pw; await signOut().catch(() => {});
      try { await comPrazo(signUp({username: em, password: pw, options: {userAttributes: {email: em}}})); }
      catch (x) { if (x && x.name === "UsernameExistsException") { try { await comPrazo(resendSignUpCode({username: em})); lkSet("codigo", "Este e-mail já tinha começado o cadastro. Enviamos um código novo para " + em + "."); return; } catch (y) { $("#lkE").value = em; $("#lkS").value = ""; lkSet("entrar", "Este e-mail já tem conta no app. Entre com a senha que você já usa (ou toque em Esqueci minha senha)."); return; } } throw x; }
      lkSet("codigo", "Enviamos um código para " + em + ". Confira também a caixa de spam.");
    } else if (lkModo === "codigo") {
      await comPrazo(confirmSignUp({username: lkEmail, confirmationCode: cd, options: {clientMetadata: {amb: AMB}}}));
      const pw0 = $("#lkSave").value;
      if (pw0) { await signOut().catch(() => {}); await comPrazo(signIn({username: lkEmail, password: pw0, options: {clientMetadata: {amb: AMB}}})); $("#lkSave").value = ""; if (await entrarPainel(true)) return; }
      lkSet("entrar", "Conta confirmada. Entre com seu e-mail e senha.");
    } else if (lkModo === "trocar") {
      await comPrazo(confirmSignIn({challengeResponse: pw})); $("#lkS").value = "";
      if (!(await entrarPainel(true))) return;
    } else if (lkModo === "esqueci") {
      await pedirCodigoDeSenha(em);
    } else if (lkModo === "nova") {
      await comPrazo(confirmResetPassword({username: lkEmail, confirmationCode: cd, newPassword: pw}));
      $("#lkS").value = "";
      $("#lkC").value = "";
      lkSet("entrar", "Senha alterada. Entre com a nova senha.");
    }
  } catch (x) {
    console.error(x);
    const n = x && x.name, M = {NotAuthorizedException: "E-mail ou senha incorretos.", UserNotFoundException: "E-mail ou senha incorretos.",
      UsernameExistsException: "Este e-mail já tem conta. Use Entrar.", CodeMismatchException: "Código incorreto.", ExpiredCodeException: "Código vencido. Peça outro.",
      InvalidPasswordException: "Senha fraca: use 8 caracteres ou mais, com um número.", LimitExceededException: "Muitas tentativas. Espere alguns minutos.",
      UserAlreadyAuthenticatedException: "Você já está conectado."};
    if (n === "UserAlreadyAuthenticatedException" && (await entrarPainel(true))) return;
    if (lkModo === "codigo" && n === "NotAuthorizedException" && /CONFIRMED/i.test(x.message || "")) { $("#lkE").value = lkEmail; lkSet("entrar", "Este e-mail já está confirmado. Entre com o e-mail e a senha (ou toque em Esqueci minha senha)."); return; }
    if (lkModo === "codigo" && n === "NotAuthorizedException") { $("#lkE").value = lkEmail; lkSet("entrar", "E-mail confirmado. Agora entre com o e-mail e a senha que você criou."); return; }
    lkErr(M[n] || (n === "Prazo" ? "A conexão demorou demais. Confira a internet e tente de novo." : "Não foi possível agora. Tente de novo."));
  } finally { bt.disabled = false; if (bt.textContent === "Aguarde…") bt.textContent = t0; }
});
{ const h = document.createElement("input"); h.type = "hidden"; h.id = "lkSave"; $("#lkF").append(h); }
$("#lkNew").addEventListener("click", () => lkSet(lkModo === "codigo" ? "entrar" : "criar"));
$("#lkForgot").addEventListener("click", () => { if (lkModo === "codigo") { resendSignUpCode({username: lkEmail}).then(() => lkSet("codigo", "Código reenviado para " + lkEmail + ".")).catch(() => lkErr("Não foi possível reenviar agora.")); } else lkSet("esqueci"); });
$("#lkBack").addEventListener("click", () => home());

const js = v => { if (!v) return null; if (typeof v === "object") return v; try { const o = JSON.parse(v); return typeof o === "string" ? JSON.parse(o) : o; } catch (e) { return null; } };
async function carregar() {
  $("#pInfo").textContent = "Carregando…";
  try {
    const all = []; let nt = null;
    do { const r = await client.models.Resposta.list({authMode: "userPool", limit: 500, nextToken: nt}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message); all.push(...(r.data || [])); nt = r.nextToken; } while (nt);
    PR = {}; NENV = {}; TODAS = {};
    all.forEach(r => { const k = r.departamentoId; NENV[k] = (NENV[k] || 0) + 1; (TODAS[k] = TODAS[k] || []).push(r); const o = PR[k];
      if (!o || (r.enviadoEm || r.createdAt) > (o.enviadoEm || o.createdAt)) PR[k] = r; });
    $("#pInfo").textContent = `Atualizado às ${new Date().toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"})}`;
  } catch (e) { console.error(e); $("#pInfo").textContent = "Sem conexão agora"; }
  painel(); waCarregar();
}
/* Agenda ANP 2027 — ambiente próprio, aberto pelo painel do pastor */
const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const ANO_AGENDA = 2027;
let mesAgenda = 0;

function mesAtualAgenda(hoje = new Date()) {
  const ano = hoje.getFullYear();
  return ano < ANO_AGENDA ? 0 : ano > ANO_AGENDA ? 11 : hoje.getMonth();
}

function eventosMes(mes) {
  const inicio = `${ANO_AGENDA}-${String(mes + 1).padStart(2, "0")}-01`;
  const dias = new Date(ANO_AGENDA, mes + 1, 0).getDate();
  const fim = inicio.slice(0, -2) + dias;
  return AG.filter(e => e.d <= fim && (e.f || e.d) >= inicio)
    .sort((a, b) => a.d.localeCompare(b.d));
}

function agendaV(mes) {
  mesAgenda = Math.max(0, Math.min(MESES.length - 1, mes));
  if (!$("#agM").children.length) {
    $("#agM").innerHTML = MESES.map((nome, m) => `<button type="button" data-agm="${m}" aria-label="${nome}">${nome.slice(0, 3)}</button>`).join("");
  }
  $("#agTitle").textContent = `${MESES[mesAgenda]} ${ANO_AGENDA}`;
  $("#agPrev").disabled = mesAgenda === 0;
  $("#agNext").disabled = mesAgenda === MESES.length - 1;
  const botoes = [...$("#agM").children];
  botoes.forEach((botao, m) => botao.setAttribute("aria-pressed", m === mesAgenda));
  botoes[mesAgenda].scrollIntoView({block: "nearest", inline: "nearest"});
  const nomeDep = id => (D.find(d => d[0] === id) || [, , ""])[2];
  $("#agL").innerHTML = eventosMes(mesAgenda).map(e => `<div class="agr"><span class="dt">${dd(e.d)}${e.f ? `<i>a ${dd(e.f)}</i>` : ""}</span><span class="nm">${esc(e.n)}${e.p.length ? `<small>${esc(e.p.map(nomeDep).filter(Boolean).join(" · "))}</small>` : ""}${e.ev ? `<span class="tp ev">Evangelismo</span>` : ""}${e.tr ? `<span class="tp tr">Treinamento</span>` : ""}</span></div>`).join("") || '<p class="hint">Nenhum evento na agenda deste mês.</p>';
}

function abrirAgenda(mes = mesAtualAgenda()) {
  show("vAgenda");
  agendaV(mes);
}

function calendarioPropaganda(mes, hoje) {
  const primeiroDia = new Date(ANO_AGENDA, mes, 1).getDay();
  const totalDias = new Date(ANO_AGENDA, mes + 1, 0).getDate();
  const prefixo = `${ANO_AGENDA}-${String(mes + 1).padStart(2, "0")}-`;
  const eventos = eventosMes(mes);
  const semana = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const cabecalho = semana.map(nome => `<abbr title="${nome}">${nome.slice(0, 3)}</abbr>`).join("");
  const dias = Array.from({length: totalDias}, (_, i) => {
    const dia = i + 1;
    const data = prefixo + String(dia).padStart(2, "0");
    const nomes = eventos.filter(e => e.d <= data && (e.f || e.d) >= data).map(e => e.n);
    const atual = hoje.getFullYear() === ANO_AGENDA && hoje.getMonth() === mes && hoje.getDate() === dia;
    const marca = nomes.length ? ` class="ag-event" title="${esc(nomes.join(" · "))}"` : "";
    return `<span${marca}${atual ? ' aria-current="date"' : ""}>${dia}</span>`;
  }).join("");
  return `<h3 class="ag-preview-title">${MESES[mes]} ${ANO_AGENDA}</h3><div class="ag-preview-grid">${cabecalho}${'<span aria-hidden="true"></span>'.repeat(primeiroDia)}${dias}</div><button type="button" class="ag-preview-open" data-ag-open="${mes}">Ver eventos do mês</button>`;
}
/* Destaques: carrossel cinematográfico montado a partir da agenda da ANP */
const PESO = /campori|congresso|conc[ií]lio|conven[cç][aã]o|santa convoca|batismo|semana|miss[aã]o|integrado|imers[aã]o|vig[ií]lia|ordena|forja|aventuri|dia d|40 dias|recolta|mutir[aã]o/i;
const peso = e => (e.ev ? 2 : 0) + (e.tr ? 1 : 0) + (e.f ? 2 : 0) + (PESO.test(e.n) ? 3 : 0) + (e.p.length > 2 ? 1 : 0);
const convoca = e => e.tr && (!e.p.length || e.p.includes("associacao-ministerial") || e.p.includes("presidencia"));
function destaques() {
  const box = $("#pDst"); if (!box || !AG.length) return;
  const hoje = new Date(), h = hoje.toISOString().slice(0, 10);
  const m0 = mesAtualAgenda(hoje);
  const doMes = m => AG.filter(e => +e.d.slice(5, 7) - 1 === m);
  const top = (L, n) => L.map(e => [e, peso(e)]).sort((a, z) => z[1] - a[1] || a[0].d.localeCompare(z[0].d)).slice(0, n).map(x => x[0]).sort((a, z) => a.d.localeCompare(z.d));
  const li = L => `<ul>${L.map(e => `<li><b>${dd(e.d).toUpperCase()}</b><span>${esc(e.n)}</span></li>`).join("")}</ul>`;
  const EM = {cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>', cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>', spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'};
  const OVC = [[255,255,255],[169,198,255]];  // branco → azul claro do padrão
  const ovc = t => { const s = t * (OVC.length - 1), i = Math.min(OVC.length - 2, Math.floor(s)), f = s - i, a = OVC[i], b = OVC[i + 1]; return `rgb(${a.map((v, k) => Math.round(v + (b[k] - v) * f)).join(",")})`; };
  const kick = t => { const L = [...t]; return `<span class="k" aria-label="${esc(t)}">${L.map((c, i) => `<i style="--i:${i};color:${ovc(L.length > 1 ? i / (L.length - 1) : 0)}" aria-hidden="true">${c === " " ? "&nbsp;" : esc(c)}</i>`).join("")}</span>`; };
  const card = (c, ic, inner, ft) => `<article class="ds ${c}"><span class="au1"></span><span class="au2"></span><span class="em"><svg class="emb" aria-hidden="true"><use href="#emb"/></svg></span><div class="ct">${inner}</div><span class="ft"><span>${ft}</span><span>ANP · 2027</span></span></article>`;
  const S = [];
  // Artes oficiais: fixas + as do mês atual e do próximo. Tocar abre o site oficial em outra aba.
  const ART = [
    {mo: 1, t: "OneVoice27 · Missão para todos", url: "https://www.adventistas.org/pt/comunicacao/projeto/onevoice27/", fixo: 1},
    {img: "jesus-faz-tudo-novo.jpg", t: "Jesus Faz Tudo Novo · Kit oficial", url: "https://downloads.adventistas.org/pt/comunicacao/materiais-de-divulgacao/arte-oficial-jesus-faz-tudo-novo/", fixo: 1},
    {mes: 0, t: "Missão Calebe 2027", sub: "Janeiro · Ministério Jovem", url: "https://downloads.adventistas.org/pt/ministerio-jovem/materiais-de-divulgacao/missao-calebe-2027-materiais-de-divulgacao/"},
    {img: "10-dias-de-clamor.jpg", mes: 1, t: "10 Dias de Clamor · 18 a 27/02", url: "https://downloads.adventistas.org/pt/ministerio-da-mulher/materiais-de-divulgacao/10-dias-de-clamor-2027/"},
    {img: "semana-santa-2027.jpg", mes: 2, t: "Semana Santa · 20 a 27/03", url: "https://downloads.adventistas.org/pt/kits/kit-semana-santa/"}];
  ART.filter(a => a.fixo || a.mes === m0 || a.mes === (m0 + 1) % 12).forEach(a => S.push(a.mo
    ? `<a class="ds art mo" href="${a.url}" target="_blank" rel="noopener" aria-label="${esc(a.t)}"><span class="mo-bg" aria-hidden="true"></span><span class="mo-gl" aria-hidden="true"></span><span class="mo-pt" aria-hidden="true">${"<i></i>".repeat(14)}</span><span class="mo-lg" aria-hidden="true"><img class="mo-em" src="/destaques/onevoice/ov-emblema.png" alt="" decoding="async"><img class="mo-ln" src="/destaques/onevoice/ov-linha.png" alt="" decoding="async"><img class="mo-tx" src="/destaques/onevoice/ov-texto.png" alt="" decoding="async"></span><span class="mo-dt">Lançamento <b>|</b> 05 de Setembro</span><span class="cap" aria-hidden="true"><i>Abrir</i></span></a>`
    : a.img
    ? `<a class="ds art${a.wide ? " wide" : ""}" href="${a.url}" target="_blank" rel="noopener"><img class="bg" src="/destaques/${a.img}" alt="" aria-hidden="true" decoding="async"${S.length ? ' loading="lazy"' : ""}><img class="fg" src="/destaques/${a.img}" alt="${esc(a.t)}" decoding="async"${S.length ? ' loading="lazy"' : ""}><span class="cap" aria-hidden="true"><i>Abrir</i></span></a>`
    : card("c0", "cal", `${kick(a.sub ? a.sub.split(" · ")[0] : "Destaque")}<h3>${esc(a.t)}</h3><p class="sub">${esc(a.sub || "")}</p><a class="kitb" href="${a.url}" target="_blank" rel="noopener">Abrir kit oficial</a>`, "Kit oficial")));
  S.push(card("c0", "cal", `${kick("Agenda ANP")}${calendarioPropaganda(m0, hoje)}`, "Calendário mensal"));
  const prox = AG.filter(e => e.d >= h).sort((a, z) => a.d.localeCompare(z.d));
  const grande = prox.find(e => peso(e) >= 5) || prox[0];
  if (grande) { const dias = Math.max(0, Math.ceil((new Date(grande.d + "T12:00:00") - hoje) / 864e5));
    S.push(card("c1", "clock", `${kick("Contagem")}<div class="big"><b>${dias}</b><span>dias<br>para</span></div><p class="nm2">${esc(grande.n)}</p><p class="sub">${esc(fr(grande.d, grande.f))}</p>${(() => { const sq = prox.filter(e => e !== grande && peso(e) >= 5).slice(0, 3); return sq.length ? `<div class="seq"><small>Na sequência</small>${li(sq)}</div>` : ""; })()}`, "Prepare o distrito")); }
  const conv = prox.filter(convoca).slice(0, 4);
  if (conv.length) S.push(card("c2", "cap", `${kick("Convocação")}<h3>Treinamentos e concílios</h3><p class="sub">Reserve na sua agenda pastoral</p>${li(conv)}`, "Presença pastoral"));
  const m1 = (m0 + 1) % 12, mes2 = top(doMes(m1), 4);
  if (mes2.length) S.push(card("c3", "cal", `${kick("Já se prepare")}<h3>Vem aí: ${MESES[m1]}</h3><p class="sub">O que está chegando no próximo mês</p>${li(mes2)}`, "Próximo mês"));
  if (typeof MID_HTML !== "undefined") S.unshift(...MID_HTML);
  box.innerHTML = S.join("");
  if (typeof carrosselAplicar === "function") carrosselAplicar(box);
  if (location.hash !== "#dev") semPrevia(box);
  $("#pDstD").innerHTML = [...box.querySelectorAll(".ds")].map((_, i) => `<i${i ? "" : ' class="on"'}></i>`).join("");
  // Coverflow 3D: cada cartão gira e afunda conforme a distância do centro.
  const cards = [...box.querySelectorAll(".ds")], dots = [...$("#pDstD").querySelectorAll("i")];
  const calma = true; // estrutura fixa: os cartões não giram, não afundam e não mudam de tamanho na rolagem
  // Mede pela posição de layout (offsetLeft), não pelo retângulo já girado — girar não altera a medida, então não há realimentação (tremida).
  const cf = () => { const mid = box.scrollLeft + box.clientWidth / 2; let at = 0, best = 1e9;
    cards.forEach((el, k) => { const d = (el.offsetLeft + el.offsetWidth / 2 - mid) / el.offsetWidth, a = Math.min(1, Math.abs(d));
      if (Math.abs(d) < best) { best = Math.abs(d); at = k; }
      if (calma) return;
      // valores arredondados e zerados perto do centro: evita a tremida ao encaixar
      const q = Math.abs(d) < .015 ? 0 : d, qa = Math.abs(q);
      el.style.setProperty("--ry", (Math.round(-q * 200) / 10) + "deg"); el.style.setProperty("--tz", Math.round(-qa * 60) + "px");
      el.style.setProperty("--sc", qa ? (1 - qa * .05).toFixed(3) : "1"); el.style.setProperty("--dim", (qa * .45).toFixed(2)); });
    if (best < .2) { cards.forEach((el, k) => el.classList.toggle("on", k === at)); dots.forEach((d, k) => d.classList.toggle("on", k === at));
      clearTimeout(cf.t); cf.t = setTimeout(() => cards[at].classList.add("vis"), 1300); } };
  let raf = 0, tR = 0; box.addEventListener("scroll", () => { box.classList.add("rolando"); clearTimeout(tR); tR = setTimeout(() => box.classList.remove("rolando"), 160);
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; cf(); }); }, {passive: true});
  requestAnimationFrame(() => requestAnimationFrame(cf));
}
function painel() { destaques(); $("#pAgN").textContent = `${AG.length} eventos · calendário oficial`;
  const ids = D.map(d => d[0]), n = ids.filter(i => PR[i]).length;
  $("#kR").textContent = n; $("#kP").textContent = ids.length - n;
  $("#kV").textContent = new Set(Object.values(VIS).flat().map(v => v.data + v.local)).size;
  const cardDep = (d, i) => { const r = PR[d[0]];
    const cv = !r && CV(d[0]).enviado, fo = LIDER[d[0]] && FOTOS[LIDER[d[0]]];
    return `<button type="button" class="dep${r ? " done" : ""}" style="--n:${i}" data-pid="${d[0]}">${fo ? `<span class="i m-foto"><img src="${fo}" alt="" loading="lazy" decoding="async"></span>` : depIc(d)}${esc(d[2])}<span class="st${cv ? " cv" : ""}">${r ? (r.termoPastorEm ? "Termo firmado · " : "Respondeu · ") + new Date(r.enviadoEm || r.createdAt).toLocaleDateString("pt-BR") : cv ? "Convite enviado" : "Pendente"}</span></button>`; };
  const ADM = ["presidencia", "secretaria", "tesouraria"];
  $("#pGridA").innerHTML = D.filter(d => ADM.includes(d[0])).map(cardDep).join("");
  $("#pGrid").innerHTML = D.filter(d => !ADM.includes(d[0])).map(cardDep).join("");
  { const on = $("#acdBtn").getAttribute("aria-expanded") === "true", t = D;
    $("#acdN").textContent = `${n}/${t.length} responderam · toque para ${on ? "recolher" : "abrir"}`; }
  pessoas();
  const c = {}; Object.values(PR).forEach(r => { const s = js(r.dados); Object.keys((s && s.pdmSel) || {}).forEach(i => { const f = PDM[+i] && PDM[+i][0]; if (f) c[f] = (c[f] || 0) + 1; }); });
  const top = Object.entries(c).sort((a, z) => z[1] - a[1]).slice(0, 8), mx = top.length ? top[0][1] : 1;
  $("#pTop").hidden = !top.length;
  $("#pBars").innerHTML = top.length ? top.map(([f, v]) => `<div class="br"><span>${esc(f)}</span><div class="tr"><i style="width:${v / mx * 100}%"></i></div><em>${v}</em></div>`).join("") : `<p class="empty">Aparece assim que chegarem respostas com prioridades.</p>`;
  if (pSel) detalhe(pSel);
}
const tx = t => String(t || "").replace(/\*/g, "").replace(/_([^_]+):_/g, "$1:");
const par = v => v && String(v).trim() ? `<p class="tx">${esc(String(v).trim())}</p>` : "";
const flsH = (A0) => { const T = (A0 || []).filter(a => typeof a === "object" && a.k), au = T.filter(a => /^audio\//.test(a.t || "")), L = T.filter(a => !/^audio\//.test(a.t || ""));
  return (au.length ? `<div class="auds">${au.map(a => `<div class="au"><span>${esc(a.titulo || "Áudio")}${a.d ? " · " + Math.floor(a.d / 60) + ":" + String(a.d % 60).padStart(2, "0") : ""}</span><audio controls preload="none" data-akey="${esc(a.k)}"></audio><a href="#" data-key="${esc(a.k)}" target="_blank" rel="noopener">Baixar</a></div>`).join("")}</div>` : "") + (L.length ? `<div class="fls">${L.map(a => `<a href="#" data-key="${esc(a.k)}" data-img="${/^image\//.test(a.t || "") || /\.(jpe?g|png|webp|gif|heic)$/i.test(a.n) ? 1 : ""}" target="_blank" rel="noopener"><span class="pi">${/\.pdf$/i.test(a.n) ? "PDF" : "IMG"}</span><span>${esc(a.n)}</span></a>`).join("")}</div>` : ""); };
function blocos(s, r) {
  const B = [], add = (t, h) => { if (h && h.trim()) B.push(`<div class="rb"><h4>${t}</h4>${h}</div>`); };
  const pk = Object.keys(s.pdmSel || {}).map(Number).sort((a, z) => a - z);
  add("Plano de Desenvolvimento Ministerial", pk.map(i => `<div class="it"><b>${i + 1}. ${esc(PDM[i] ? PDM[i][0] : "")}</b>${par(s.pdmSel[i])}${flsH((s.pdmSelAnx || {})[i])}</div>`).join("") + ((s.pdm && s.pdm.trim()) || (s.pdmAnx || []).length ? `<div class="it"><small>Além dessas prioridades</small>${par(s.pdm)}${flsH(s.pdmAnx)}</div>` : ""));
  const a = s.a || {}; add("Alinhamento estratégico", par(a.txt) + A_F.map(([k, l]) => a[k] && a[k].trim() ? `<div class="it"><small>${l}</small>${par(a[k])}</div>` : "").join("") + flsH(s.anx));
  (s.vis || []).forEach((v, i) => add("Visita ao distrito · " + esc(fd(v.data)) + (v.local ? " · " + esc(v.local) : ""), par(v.txt) + V_F.map(([k, l]) => v[k] && v[k].trim() ? `<div class="it"><small>${l}</small>${par(v[k])}</div>` : "").join("") + flsH(v.anx)));
  add("Frentes de evangelismo 2027", (s.ev || []).filter(e => (e.exp || "").trim() || (e.anx || []).length).map(e => `<div class="it"><b>${esc(e.nome)}</b><small>${esc(fr(e.data, e.fim))}</small>${par(e.exp)}${flsH(e.anx)}</div>`).join(""));
  add("Agenda ANP 2027", Object.entries(s.sel || {}).sort((x, y) => (AG[x[0]] ? AG[x[0]].d : "").localeCompare(AG[y[0]] ? AG[y[0]].d : "")).map(([i, v]) => AG[i] ? `<div class="it"><b>${esc(AG[i].n)}</b><small>${esc(fr(AG[i].d, AG[i].f))}</small>${par(v) || ((s.selAnx || {})[i] || []).length ? par(v) : `<span class="vz">Marcado, sem comentário</span>`}${flsH((s.selAnx || {})[i])}</div>` : "").join("")
    + (s.extra || []).filter(x => (x.nome || "").trim() || (x.exp || "").trim() || (x.anx || []).length).map(x => `<div class="it"><b>${esc(x.nome || "Outra atividade")}</b><small>${esc(fr(x.data))}</small>${par(x.exp)}${flsH(x.anx)}</div>`).join(""));
  add("Construindo juntos", par(s.d) + flsH(s.dAnx));
  const q = new Date(s.termo || s.enviadoEm || Date.now());
  const tp = r && r.termoPastorEm;
  add("Termo de alinhamento 2027", termoAss(s, r) + (r && !tp ? `<button type="button" class="send sm" data-assinar="1">Assinar o termo como Pr. Eduardo</button>` : ""));
  return B.join("") || `<p class="vz">Enviado sem respostas preenchidas.</p>`;
}
async function detalhe(id) {
  const d = D.find(x => x[0] === id), r = PR[id]; pSel = id; $("#pDet").hidden = false;
  $("#pDetT").textContent = d ? d[2] : id;
  liderCard(id); $("#pConv").hidden = !!r; if (!r) convite(id);
  if (!r) { $("#pDetM").textContent = "Ainda sem resposta." + (LIDER[id] ? " Líder: " + LIDER[id] + "." : ""); $("#pDetX").innerHTML = ""; $("#pPdf").hidden = $("#pCopy").hidden = $("#pDel").hidden = true; return; }
  $("#pPdf").hidden = $("#pCopy").hidden = $("#pDel").hidden = false;
  const q = new Date(r.enviadoEm || r.createdAt), s = js(r.dados) || {};
  $("#pDetM").textContent = `${r.liderNome || ""} · enviado em ${q.toLocaleDateString("pt-BR")} às ${q.toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"})}${NENV[id] > 1 ? ` · ${NENV[id]} envios (mostrando o mais recente)` : ""}`;
  $("#pDetX").innerHTML = blocos(s, r);
  for (const el of $("#pDetX").querySelectorAll("a[data-key]")) {
    try { const u = (await getUrl({path: el.dataset.key, options: {expiresIn: 3600}})).url.toString(); el.href = u;
      if (el.dataset.img) { const im = new Image(); im.src = u; im.alt = ""; im.loading = "lazy"; el.querySelector(".pi").replaceWith(im); }
    } catch (e) { el.removeAttribute("href"); el.title = "Não foi possível abrir"; }
  }
  for (const au of $("#pDetX").querySelectorAll("audio[data-akey]")) { try { au.src = (await getUrl({path: au.dataset.akey, options: {expiresIn: 3600}})).url.toString(); } catch (e) {} }
}
$("#bPainel").addEventListener("click", () => abrirPainel());
$("#pBack").addEventListener("click", home);
$("#pRef").addEventListener("click", async () => { const b = $("#pRef"); b.classList.add("gira"); await carregar(); b.classList.remove("gira"); });
$("#pOut").addEventListener("click", async () => { await signOut().catch(() => {}); if (document.body.classList.contains("eqm")) { location.reload(); return; } OWN = false; PR = {}; pSel = null; $("#pDet").hidden = true; trava(); });
document.querySelectorAll("#acdG").forEach(g => g.addEventListener("click", e => { const x = e.target.closest("[data-pid]"); if (x) { detalhe(x.dataset.pid); $("#pDet").scrollIntoView({behavior: "smooth"}); } }));
$("#pDetX").addEventListener("click", e => { const a = e.target.closest("a[data-key]"); if (a && a.getAttribute("href") === "#") e.preventDefault(); });
$("#pCopy").addEventListener("click", async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(tx(PR[pSel].texto)); b.textContent = "Copiado"; setTimeout(() => b.textContent = "Copiar texto", 1800); } catch (x) {} });
const dh = v => { const q = new Date(v); return `${q.toLocaleDateString("pt-BR")} às ${q.toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"})}`; };
function termoAss(s, r) {
  const ass = (nm, papel, dt) => `<div class="ass${dt ? " feito" : ""}"><b>${esc(nm)}</b><small>${esc(papel)}</small><span>${dt ? "Aceite eletrônico em " + dh(dt) : "Aguardando aceite"}</span></div>`;
  const d = D.find(x => x[0] === (r && r.departamentoId));
  return `<div class="asss">${ass((s.id && s.id.nome) || (r && r.liderNome) || "Líder", d ? d[2] : "Departamento", s.termo || (r && r.enviadoEm))}${ass("Pr. Eduardo Montanha", "Pastor do Distrito de Ivaiporã", r && r.termoPastorEm)}</div>`;
}
function imprimirTermo() {
  const r = PR[pSel]; if (!r) return; const s = js(r.dados) || {}, d = D.find(x => x[0] === r.departamentoId), dep = d ? d[2] : r.departamento || "";
  const art = /^(Desbravadores)/.test(dep) ? "dos" : /^(Publicações)/.test(dep) ? "das" : /^(Ministério|Evangelismo|Serviço)/.test(dep) ? "do" : "da", nm = esc((s.id && s.id.nome) || r.liderNome || "");
  $("#printArea").innerHTML = `<div class="pa">
    <div class="ph"><img src="/assets/anp-logo-azul.png" alt=""><div><h1>TERMO DE ALINHAMENTO 2027</h1><small>${esc(dep.toUpperCase())} · DISTRITO DE IVAIPORÃ</small></div></div>
    <p class="pt2">Eu, <b>${nm}</b>, responsável pela área ${art} <b>${esc(dep)}</b>, e o <b>Pr. Eduardo Montanha</b>, do Distrito de Ivaiporã, construímos juntos este alinhamento para 2027: metas, prioridades, visitas, frentes de evangelismo, treinamentos e atividades do calendário da ANP.</p>
    <p class="pt2">Confirmo que estas contribuições expressam as orientações do meu departamento. Este termo é firmado pelas duas partes, assumindo o compromisso de trabalharmos alinhados ao longo do ano.</p>
    ${blocos(s).replace(/<div class="rb"><h4>Termo de alinhamento 2027<\/h4>[\s\S]*$/, "")}
    ${termoAss(s, r)}
    <p class="cod">Registro nº ${esc(String(r.id).slice(0, 8).toUpperCase())} · Documento gerado em ${dh(Date.now())} · Planejamento 2027 · Distrito de Ivaiporã · Associação Norte Paranaense</p></div>`;
  document.body.classList.add("pt");
  const fim = () => { document.body.classList.remove("pt"); window.removeEventListener("afterprint", fim); };
  window.addEventListener("afterprint", fim); setTimeout(() => window.print(), 150);
}
$("#pPdf").addEventListener("click", imprimirTermo);
$("#pDetX").addEventListener("click", async e => { const b = e.target.closest("[data-assinar]"); if (!b) return; const r = PR[pSel]; if (!r) return;
  if (!b.dataset.c) { b.dataset.c = 1; b.textContent = "Toque de novo para confirmar sua assinatura"; setTimeout(() => { if (b.isConnected) { delete b.dataset.c; b.textContent = "Assinar o termo como Pr. Eduardo"; } }, 3500); return; }
  b.disabled = true; b.textContent = "Assinando…";
  try { const x = await client.models.Resposta.update({id: r.id, termoPastorEm: new Date().toISOString()}, {authMode: "userPool"}); if (x.errors && x.errors.length) throw new Error(x.errors[0].message); await carregar(); }
  catch (err) { console.error(err); b.disabled = false; b.textContent = "Não foi possível assinar. Tente de novo."; } });
$("#iGo").addEventListener("click", () => { if (cur) LS.set("pe27intro:" + cur[0], 1); $("#fIntro").hidden = true; scrollTo({top: $("#vForm").getBoundingClientRect().top + scrollY - 10, behavior: "smooth"}); });
$("#pAgBtn").addEventListener("click", () => abrirAgenda());
$("#pDst").addEventListener("click", e => {
  const botao = e.target.closest("[data-ag-open]");
  if (botao) abrirAgenda(Number(botao.dataset.agOpen));
});
const mostrar = el => requestAnimationFrame(() => { const r = el.getBoundingClientRect(); if (r.top > innerHeight * .72) scrollBy({top: Math.min(r.top - innerHeight * .35, r.height), behavior: "smooth"}); });
const ferQ = document.querySelectorAll("#ferG .fe").length, ferT = on => $("#ferN").textContent = `${ferQ} apps · toque para ${on ? "recolher" : "abrir"}`; ferT(false);
$("#ferBtn").addEventListener("click", () => { const b = $("#ferBtn"), on = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", on); $("#ferG").hidden = !on; ferT(on); if (on) mostrar($("#ferG")); });
for (const k of ["mp", "alvo", "mig", "iga", "acd", "adm", "dep", "atd"]) $("#" + k + "Btn").addEventListener("click", () => { const b = $("#" + k + "Btn"), on = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", on); $("#" + k + "G").hidden = !on; if (on) mostrar($("#" + k + "G"));
  if ($("#" + k + "N")) $("#" + k + "N").textContent = $("#" + k + "N").textContent.replace(/toque para \w+$/, "toque para " + (on ? "recolher" : "abrir"));
  if (!on && pSel && $("#" + k + "G").querySelector(`[data-pid="${pSel}"]`)) { pSel = null; $("#pDet").hidden = true; } });
/* Convite pelo WhatsApp: número e mensagem por departamento (guardados neste aparelho) */
const CV = id => LS.get("pe27cv:" + id) || {};
const linkDep = id => location.origin + "/#" + id;
function msgPadrao(id) { const d = D.find(x => x[0] === id) || [, , id], nm = (LIDER[id] || "").split(" ")[0];
  return `Olá${nm ? ", " + nm : ""}! Aqui é o Pr. Eduardo Montanha, do Distrito de Ivaiporã.\n\nEstou construindo o Planejamento 2027 do distrito e quero alinhar com a área ${d[2]}. Preparei um espaço rápido para você registrar suas prioridades, visitas e frentes de evangelismo. Pode escrever, anexar arquivos ou gravar áudio, e tudo é opcional.\n\n${linkDep(id)}\n\nMuito obrigado pela parceria!`; }
function convite(id) { const c = CV(id); $("#cvTel").value = c.tel || ""; $("#cvMsg").value = c.msg || msgPadrao(id); grow($("#cvMsg"));
  $("#cvInfo").textContent = c.enviado ? "Convite enviado em " + dh(c.enviado) + "." : ""; }
const cvSalvar = () => { if (!pSel) return; const c = CV(pSel); c.tel = $("#cvTel").value.trim(); const m = $("#cvMsg").value; c.msg = m === msgPadrao(pSel) ? "" : m; LS.set("pe27cv:" + pSel, c); };
$("#cvTel").addEventListener("input", cvSalvar); $("#cvMsg").addEventListener("input", e => { grow(e.target); cvSalvar(); });
$("#cvGo").addEventListener("click", () => { if (!pSel) return; cvSalvar();
  let n = ($("#cvTel").value || "").replace(/\D/g, ""); if (n.length === 10 || n.length === 11) n = "55" + n;
  const url = (n ? "https://wa.me/" + n : "https://wa.me/") + "?text=" + encodeURIComponent($("#cvMsg").value);
  const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.append(a); a.click(); a.remove();
  const c = CV(pSel); c.enviado = new Date().toISOString(); LS.set("pe27cv:" + pSel, c); convite(pSel); painel(); });
// Ferramentas: o próprio link (target=_blank / App Store) abre fora; nunca navega dentro do app.
document.querySelectorAll(".fe[data-ext]").forEach(a => a.addEventListener("click", () => aviso("Abrindo " + a.querySelector(".fn").textContent + "…")));
$("#agBack").addEventListener("click", () => show("vPainel"));
$("#agM").addEventListener("click", e => {
  const botao = e.target.closest("[data-agm]");
  if (botao) agendaV(Number(botao.dataset.agm));
});
$("#agPrev").addEventListener("click", () => agendaV(mesAgenda - 1));
$("#agNext").addEventListener("click", () => agendaV(mesAgenda + 1));
$("#pDel").addEventListener("click", async e => { const bt = e.currentTarget, id = pSel, L = TODAS[id] || [];
  if (!L.length) return;
  if (!bt.dataset.c) { bt.dataset.c = 1; bt.textContent = `Toque de novo para apagar ${L.length > 1 ? L.length + " envios" : "a resposta"}`; setTimeout(() => { delete bt.dataset.c; bt.textContent = "Apagar resposta"; }, 3000); return; }
  delete bt.dataset.c; bt.disabled = true; bt.textContent = "Apagando…";
  for (const r of L) {
    for (const a of (js(r.anexos) || [])) { try { await remove({path: a.k}); } catch (x) {} }
    try { await client.models.Resposta.delete({id: r.id}, {authMode: "userPool"}); } catch (x) { console.error(x); }
  }
  bt.disabled = false; bt.textContent = "Apagar resposta"; await carregar(); });

/* ===== Deslizar para o lado: troca de departamento (formulário e painel) ===== */
function swipe(el, fn) {
  let x0 = 0, y0 = 0, ok = false;
  el.addEventListener("touchstart", e => { const t = e.target;
    ok = e.touches.length === 1 && !t.closest(".sl, textarea, input, select, audio, .fls, .auds");
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive: true});
  el.addEventListener("touchend", e => { if (!ok) return; ok = false;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) fn(dx < 0 ? 1 : -1); }, {passive: true});
}
function vizinho(id, dir) { const i = D.findIndex(d => d[0] === id); return D[(i + dir + D.length) % D.length]; }
function aviso(t) { let el = $("#toast"); if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.append(el); }
  el.textContent = t; el.classList.remove("on"); void el.offsetWidth; el.classList.add("on"); }
// Deslizar para a direita = voltar à tela principal (não avança para outro departamento).
swipe($("#vForm"), dir => { if (dir > 0 || !cur) return; recStop(); home(); });
swipe($("#agL"), dir => agendaV(mesAgenda + dir));
swipe($("#pDet"), dir => { if (dir > 0 || !pSel) return; pSel = null; $("#pDet").hidden = true; $("#acdSec").scrollIntoView({behavior: "smooth", block: "start"}); });
if (import.meta.env.DEV && location.search.includes("demo")) {
  const s = {id: {nome: "Ludmila Reis"}, pdmSel: {0: "Mais oração nas igrejas", 4: ""}, pdm: "Atenção às mulheres novas", a: {txt: "Evangelismo feminino"}, anx: [{n: "plano.pdf", t: "application/pdf", k: "anexos/x/plano.pdf"}, {n: "foto.jpg", t: "image/jpeg", k: "anexos/x/foto.jpg"}],
    vis: [], ev: [{nome: "10 Dias de Oração", data: "2027-02-18", fim: "2027-02-27", exp: "Teste frente", anx: [{n: "audio.m4a", t: "audio/mp4", d: 83, k: "anexos/x/a.m4a"}]}], sel: {13: "Quero apoio", 6: ""}, extra: [{nome: "Retiro", data: "2027-05-05", exp: "Ajuda"}], d: "Teste juntos", termo: new Date().toISOString()};
  PR = {mulher: {id: "a1b2c3d4-9999", departamentoId: "mulher", liderNome: "Ludmila Reis", enviadoEm: new Date().toISOString(), texto: "*X*", dados: JSON.stringify(s)}}; NENV = {mulher: 2};
  show("vPainel"); painel(); $("#acdBtn").click(); detalhe("mulher");
}

grid();
// Página inicial única: o painel (com login). Líderes entram pelo link do próprio departamento (…/#id).
const h = location.hash.slice(1); if (h && D.some(d => d[0] === h)) open(h); else abrirPainel();
window.addEventListener("hashchange", () => { if ((location.hash === "#dev") !== DEV || (location.hash === "#rca") !== RCA || (location.hash === "#equipe") !== EQUIPE) { location.reload(); return; } const k = location.hash.slice(1); if (D.some(d => d[0] === k) && (!cur || cur[0] !== k)) open(k); });

/* Atualização automática: o ícone na tela de início reabre a versão antiga da memória do celular.
   Ao voltar para o app (e a cada 5 min aberto), confere /version.json e recarrega se houver versão nova. */
let checando = false;
async function conferirVersao() {
  if (checando || import.meta.env.DEV || document.visibilityState !== "visible") return;
  checando = true;
  try {
    const r = await fetch("/version.json?t=" + Date.now(), {cache: "no-store"});
    const {v} = await r.json();
    if (v && v !== __VERSAO__ && !REC) { if (cur) save(true); location.reload(); }
  } catch (e) {} finally { checando = false; }
}
document.addEventListener("visibilitychange", conferirVersao);
window.addEventListener("pageshow", e => { if (e.persisted) conferirVersao(); });
window.addEventListener("focus", conferirVersao);
setInterval(conferirVersao, 5 * 60 * 1000);
conferirVersao();

/* iPhone: bloqueia o zoom por pinça e por toque duplo (o app fica fixo, como um app nativo) */
["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, e => e.preventDefault(), {passive: false}));
let ultimoToque = 0;
document.addEventListener("touchend", e => { const agora = Date.now(); if (agora - ultimoToque < 320 && !e.target.closest("input, textarea, select")) e.preventDefault(); ultimoToque = agora; }, {passive: false});

/* ===== Meu Planejamento (só o pastor; salvo na nuvem, modelo Plano) ===== */
const PLANOS = {
  planejador: {t: "Meu Planejador", f: [["visao", "Visão do distrito para 2027", "Onde quero que o distrito esteja no fim de 2027"], ["metas", "Metas principais", "As 3 a 5 metas que guiam o ano"], ["tri1", "Prioridades do 1º trimestre", "O que precisa acontecer de janeiro a março"], ["enviar", "O que vai para a Administração", "O que quero levar à Presidência, Secretaria e Tesouraria"], ["notas", "Anotações livres", ""]]},
  itinerario: {t: "Meu Itinerário", it: 1},
  adm: {t: "Meu Planejamento Adm", f: [["metas", "Metas administrativas", ""], ["financas", "Finanças e orçamento", "Dízimos, ofertas, metas por igreja"], ["secretaria", "Secretaria e registros", "ACMS, atas, transferências, cadastro"], ["patrimonio", "Patrimônio e obras", "Reformas, construções, documentação"], ["comissoes", "Reuniões e comissões", "Calendário de comissões e assembleias"], ["obs", "Observações", ""]]}
};
let plnK = null, plnD = {}, tPln = 0;
const plnStatus = (t, ok) => { const e = $("#plnS"); e.textContent = t; e.classList.toggle("ok", !!ok); };
function plnRows() { const P = PLANOS[plnK]; if (!P.r) return ""; const L = plnD[P.r.k] = plnD[P.r.k] || [];
  return `<div class="pf"><label>${P.r.l}</label><div id="plnR">${L.map((x, i) => `<div class="rw">${P.r.c.map(([k, l, ty, w]) => `<input class="${w ? "w" : ""}" type="${ty}" placeholder="${l}" aria-label="${l}" data-ri="${i}" data-rk="${k}" value="${esc(x[k] || "")}">`).join("")}<button type="button" class="rm" data-rm="${i}" aria-label="Remover">×</button></div>`).join("")}</div><button type="button" class="addr" id="plnAdd">+ Adicionar</button></div>`; }
function plnRender() { const P = PLANOS[plnK]; if (P.it) return itRender();
  $("#plnF").innerHTML = P.f.map(([k, l, ph]) => `<div class="pf"><label for="pl_${k}">${l}</label><textarea id="pl_${k}" data-pk="${k}" placeholder="${esc(ph)}">${esc(plnD[k] || "")}</textarea></div>`).join("") + plnRows();
  document.querySelectorAll("#plnF textarea").forEach(grow); }
async function plnSalvar() { if (!plnK) return; plnStatus("Salvando…");
  try { const ent = {chave: plnK, dados: JSON.stringify(plnD), atualizadoEm: new Date().toISOString()};
    let r = await client.models.Plano.update(ent, {authMode: "userPool"});
    if (!r.data) r = await client.models.Plano.create(ent, {authMode: "userPool"});
    if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
    plnStatus("Salvo na nuvem às " + new Date().toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"}), true);
  } catch (e) { console.error(e); LS.set("pe27plano:" + plnK, plnD); plnStatus("Sem conexão: guardado neste aparelho, tento de novo ao editar."); } }
const plnMudou = () => { clearTimeout(tPln); plnStatus("Salvando…"); tPln = setTimeout(plnSalvar, 700); };
async function abrirPlano(k) { plnK = k; plnD = LS.get("pe27plano:" + k) || {}; $("#plnT").textContent = PLANOS[k].t; plnStatus("Carregando…"); plnRender(); show("vPlano");
  try { const r = await client.models.Plano.get({chave: k}, {authMode: "userPool"}); if (r.data && plnK === k) { plnD = js(r.data.dados) || {}; plnRender(); } plnStatus("Tudo é salvo sozinho na nuvem, só para você."); }
  catch (e) { console.error(e); plnStatus("Sem conexão agora: mostrando o que está neste aparelho."); } }
$("#mpG").addEventListener("click", e => { const b = e.target.closest("[data-plano]"); if (b) abrirPlano(b.dataset.plano); });
$("#plnBack").addEventListener("click", () => { if (tPln) { clearTimeout(tPln); plnSalvar(); } plnK = null; show("vPainel"); });
$("#plnF").addEventListener("input", e => { const t = e.target;
  if (t.dataset.pk) { plnD[t.dataset.pk] = t.value; grow(t); }
  else if (t.dataset.rk) { plnD[PLANOS[plnK].r.k][+t.dataset.ri][t.dataset.rk] = t.value; }
  plnMudou(); });
$("#plnF").addEventListener("click", e => { const P = PLANOS[plnK]; if (!P || !P.r) return;
  if (e.target.id === "plnAdd") { plnD[P.r.k].push({}); plnRender(); const L = document.querySelectorAll("#plnR .rw"); const u = L[L.length - 1]; if (u) u.querySelector("input").focus(); }
  const rm = e.target.closest("[data-rm]"); if (rm) { plnD[P.r.k].splice(+rm.dataset.rm, 1); plnRender(); plnMudou(); } });
swipe($("#vPlano"), dir => { if (dir < 0) $("#plnBack").click(); });

/* ===== Meu Itinerário: gerador padrão ANP =====
   Regra ANP (teste): cada IGREJA organizada recebe 1 sábado, 1 quarta e 1 domingo por mês.
   As vagas que sobram vão para os GRUPOS em rodízio contínuo. Datas de concílios/encontros pastorais ficam bloqueadas. */
const DIAS = [["sab", "Sábado", 6], ["qua", "Quarta", 3], ["dom", "Domingo", 0]];
const PERIODOS = [["T1", "1º tri", 0, 2], ["T2", "2º tri", 3, 5], ["T3", "3º tri", 6, 8], ["T4", "4º tri", 9, 11]];
const ANO_IT = 2027, MESES_C = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hm = h => !h ? "" : h.replace(/^0/, "").replace(":00", "h").replace(":", "h");
const bloqueia = e => e.tr && (e.f || /conc[ií]lio|encontro pastoral/i.test(e.n));
/* Horário sempre em 24 h ("09:00", "19:30"), de 15 em 15 min: sem AM/PM, seja qual for o idioma do celular */
const HORAS = Array.from({length: 76}, (_, i) => { const m = 5 * 60 + i * 15; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); });
function hOpcoes(v, vazio) { v = String(v || "").slice(0, 5); const L = v && !HORAS.includes(v) ? [...HORAS, v].sort() : HORAS;
  return (vazio || !v ? `<option value=""${v ? "" : " selected"}>—</option>` : "") + L.map(h => `<option${h === v ? " selected" : ""}>${h}</option>`).join(""); }
function itBase(nome) { const d = DISTRITOS.find(x => x[0] === nome); return d ? d[1].map(([n, t, m]) => ({n, t, m, sab: "09:00", sab2: "", qua: "19:30", dom: "19:00"})) : []; }
function itGerar(D0) {
  const igs = D0.igs || [], I = igs.filter(g => g.t === "I"), G = igs.filter(g => g.t === "G").sort((a, z) => z.m - a.m);
  const bloq = {}, ev = {};
  AG.forEach(e => { const a = new Date(e.d + "T12:00:00"), z = new Date((e.f || e.d) + "T12:00:00");
    for (let d = new Date(a); d <= z; d.setDate(d.getDate() + 1)) { const k = iso(d); (ev[k] = ev[k] || []).push(e.n); if (bloqueia(e)) bloq[k] = e.n; } });
  const out = {}, gp = {sab: 0, qua: 0, dom: 0};
  for (let m = 0; m < 12; m++) {
    for (const [k, , wd] of DIAS) {
      const slots = []; for (let d = new Date(ANO_IT, m, 1); d.getMonth() === m; d.setDate(d.getDate() + 1)) if (d.getDay() === wd) { const s0 = iso(d); if (bloq[s0]) out[s0] = {k, bloq: bloq[s0]}; else slots.push(s0); }
      const ord = I.filter(g => g[k]); const rot = ord.length ? m % ord.length : 0; const fila = ord.slice(rot).concat(ord.slice(0, rot));
      const grp = G.filter(g => g[k]);
      slots.forEach((s0, i) => { let g = fila[i];
        if (!g && grp.length) { g = grp[gp[k] % grp.length]; gp[k]++; }
        if (!g && ord.length) g = ord[(i - fila.length) % ord.length];
        out[s0] = {k, ig: g ? g.n : "", h: g ? g[k] : ""}; });
    }
  }
  Object.entries(D0.ajustes || {}).forEach(([s0, a]) => { if (!out[s0]) return; if (a.ig !== undefined) { out[s0].ig = a.ig; const g = igs.find(x => x.n === a.ig); out[s0].h = g ? g[out[s0].k] : ""; delete out[s0].bloq; } if (a.h !== undefined && !out[s0].bloq) out[s0].h = a.h; if (a.nota !== undefined) out[s0].nota = a.nota; });
  return {out, ev};
}
const itAbertos = new Set();
const itDatas = (out, m, dias) => Object.keys(out).filter(k => +k.slice(5, 7) - 1 === m && !out[k].bloq && (dias || ["sab", "qua", "dom"]).includes(out[k].k)).sort();
const IT_IC = {pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>', igr: '<path d="M12 2.5v4M10 4.5h4"/><path d="M5 21V11l7-4.5 7 4.5v10"/><path d="M10 21v-5h4v5"/>',
  ck: '<path d="M5 12.5l4.2 4.2L19 7"/>', seta: '<path d="M9 6l6 6-6 6"/>', rel: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'};
const itIc = k => `<svg class="ic" viewBox="0 0 24 24">${IT_IC[k]}</svg>`;
function itRender() {
  const D0 = plnD;
  /* distrito fixo: o do painel. Se o plano salvo era de outro distrito, recomeça com as igrejas deste. */
  if (D0.dist !== MEU_DIST || !D0.igs || !D0.igs.length) { D0.dist = MEU_DIST; D0.igs = itBase(MEU_DIST); D0.ajustes = {}; }
  if (!PERIODOS.some(p => p[0] === D0.per)) D0.per = "T1"; D0.ajustes = D0.ajustes || {}; delete D0.ferias;
  D0.dias = D0.dias && D0.dias.length ? D0.dias : ["sab", "qua", "dom"];
  const pi = PERIODOS.findIndex(p => p[0] === D0.per), per = PERIODOS[pi], {out} = itGerar(D0);
  const opts = sel => `<option value="">Livre / fora do distrito</option>` + D0.igs.map(g => `<option${g.n === sel ? " selected" : ""}>${esc(g.n)}</option>`).join("");
  const nI = D0.igs.filter(g => g.t === "I").length, nG = D0.igs.filter(g => g.t === "G").length;
  const contaDia = k => { let n = 0; for (let m = per[2]; m <= per[3]; m++) n += itDatas(out, m, [k]).length; return n; };
  let meses = "";
  for (let m = per[2]; m <= per[3]; m++) {
    const L = itDatas(out, m, D0.dias);
    meses += `<details class="itm"${itAbertos.has(m) ? " open" : ""} data-itm="${m}"><summary><span class="itmi">${MESES_C[m]}</span><span class="itmt"><b>${MESES[m]}</b><small>${L.length} atendimento${L.length === 1 ? "" : "s"}</small></span>${itIc("seta")}</summary><div class="itml">` +
      L.map((k, n) => { const o = out[k], dia = DIAS.find(x => x[0] === o.k)[1].slice(0, 3), a = D0.ajustes[k] || {}, cu = a.h !== undefined;
        return `<div class="itr" style="--k:${n}"><span class="itd"><b>${+k.slice(8)}</b>${dia}</span><select data-itd="${k}" aria-label="Igreja em ${k.slice(8)}/${k.slice(5, 7)}">${opts(o.ig)}</select>` +
          `<span class="ith${cu ? " cu" : ""}${o.ig ? "" : " vz"}"><select data-ith="${k}" aria-label="Horário em ${k.slice(8)}/${k.slice(5, 7)}${cu ? " (personalizado)" : ""}"${o.ig ? "" : " disabled"}>${hOpcoes(o.h)}</select>` +
          (cu ? `<button type="button" class="itrs" data-itrs="${k}" aria-label="Voltar ao horário padrão da igreja" title="Voltar ao horário padrão">${itIc("rel")}</button>` : "") + `</span></div>`; }).join("") + `</div></details>`;
  }
  $("#plnF").innerHTML = `
    <div class="itdist"><span class="itdi">${itIc("pin")}</span><span class="itdt"><small>Distrito</small><b>${esc(MEU_DIST)}</b></span><span class="itdn">${nI} igreja${nI === 1 ? "" : "s"} · ${nG} grupo${nG === 1 ? "" : "s"}</span></div>
    <div class="itseg" role="tablist" aria-label="Trimestre" style="--n:${PERIODOS.length};--i:${pi}"><i aria-hidden="true"></i>${PERIODOS.map(p => `<button type="button" role="tab" data-itp="${p[0]}" aria-selected="${p[0] === D0.per}">${p[1]}</button>`).join("")}</div>
    <div class="itdias" role="group" aria-label="Dias de culto">${DIAS.map(([k, l]) => `<button type="button" data-itdia="${k}" aria-pressed="${D0.dias.includes(k)}"><span class="ick">${itIc("ck")}</span><b>${l}</b><small>${contaDia(k)} cultos</small></button>`).join("")}</div>
    ${meses}
    <details class="itc"><summary><span class="itmi">${itIc("igr")}</span><span class="itmt"><b>Igrejas e horários</b><small>horário padrão de cada igreja</small></span>${itIc("seta")}</summary>
      <p class="hint">Este é o horário padrão de cada igreja. Para um dia específico, toque no horário dentro do mês. Escolha "—" para a igreja não entrar naquele dia. "2º sáb" é para igrejas com dois cultos no sábado.</p>
      ${D0.igs.map((g, i) => `<div class="itg"><div class="itn">${esc(g.n)} <button type="button" class="itt ${g.t}" data-itt="${i}">${g.t === "I" ? "Igreja" : "Grupo"}</button></div>
        <div class="ith4">${[["sab", "Sáb"], ["sab2", "2º sáb"], ["qua", "Qua"], ["dom", "Dom"]].map(([k, l]) => `<label>${l}<select data-igi="${i}" data-igk="${k}">${hOpcoes(g[k] || "", true)}</select></label>`).join("")}</div></div>`).join("")}
    </details>
    <div class="row-b itx"><button type="button" class="send" id="itPdf">Gerar PDF do itinerário</button><button type="button" class="ghost" id="itWa">Enviar no WhatsApp</button></div>
    <p class="hint">Regra ANP: cada igreja organizada recebe 1 sábado, 1 quarta e 1 domingo por mês; as vagas restantes vão para os grupos em rodízio. Toque na igreja para trocar e no horário para personalizar.</p>`;
}
function itTexto() { const D0 = plnD, per = PERIODOS.find(p => p[0] === D0.per), {out} = itGerar(D0), L = [`*ITINERÁRIO PASTORAL · ${per[1].toUpperCase()} ${ANO_IT}*`, `Pr. Eduardo Montanha · Distrito de ${D0.dist}`, ""];
  for (let m = per[2]; m <= per[3]; m++) { L.push(`*${MESES[m].toUpperCase()}*`);
    itDatas(out, m, D0.dias).forEach(k => { const o = out[k]; L.push(`${k.slice(8)}/${k.slice(5, 7)} ${DIAS.find(x => x[0] === o.k)[1].slice(0, 3)} · ${(o.ig || "Livre") + (o.h ? " · " + hm(o.h) : "")}`); }); L.push(""); }
  return L.join("\n"); }
function itPdf() { const D0 = plnD, per = PERIODOS.find(p => p[0] === D0.per), {out, ev} = itGerar(D0), nomeP = per[0] === "A" ? `Ano ${ANO_IT}` : `${per[1].replace("tri", "trimestre").replace("sem", "semestre")} ${ANO_IT}`;
  const capa = `<section class="ip ipc"><div class="ipl"><small>ITINERÁRIO PASTORAL</small><h1>${esc(nomeP.toUpperCase())}</h1><p>${MESES[per[2]].toUpperCase()} – ${MESES[per[3]].toUpperCase()} ${ANO_IT}</p><i></i><div class="ipa"><b>Pr. Eduardo Montanha</b><span>Distrito de ${esc(D0.dist)}</span></div></div>
    <div class="ipr"><img src="/assets/anp-logo-azul.png" alt=""><h2>Igrejas do distrito</h2><ul>${D0.igs.map(g => `<li><b>${esc(g.n)}</b><span>${g.t === "I" ? "Igreja" : "Grupo"}${g.sab ? " · Sáb " + hm(g.sab) : ""}${g.sab2 ? " e " + hm(g.sab2) : ""}${g.qua ? " · Qua " + hm(g.qua) : ""}${g.dom ? " · Dom " + hm(g.dom) : ""}</span></li>`).join("")}</ul><p class="ipf">Associação Norte Paranaense · Planejamento ${ANO_IT}</p></div></section>`;
  let pags = "";
  for (let m = per[2]; m <= per[3]; m++) {
    const d1 = new Date(ANO_IT, m, 1), off = d1.getDay(), nd = new Date(ANO_IT, m + 1, 0).getDate(), sem = Math.ceil((off + nd) / 7); let cel = "";
    for (let i = 0; i < off; i++) cel += `<div class="ipd vz"></div>`;
    for (let d = 1; d <= nd; d++) { const k = iso(new Date(ANO_IT, m, d)), wd = (off + d - 1) % 7, o0 = out[k], o = o0 && !o0.bloq && (D0.dias || ["sab", "qua", "dom"]).includes(o0.k) ? o0 : null, e = [];
      cel += `<div class="ipd${wd === 0 || wd === 6 ? " fds" : ""}"><b>${d}</b>${o ? (o.ig ? `<span class="igr">${esc(o.ig)}</span>${o.h ? `<small>${hm(o.h)}</small>` : ""}` : "") : ""}${o && o.nota ? `<small class="nt">${esc(o.nota)}</small>` : ""}${e.map(x => `<em>${esc(x)}</em>`).join("")}</div>`; }
    pags += `<section class="ip"><header><h1>${MESES[m].toUpperCase()} ${ANO_IT}</h1><div><b>ITINERÁRIO PASTORAL · ${esc(nomeP.toUpperCase())}</b><span>Pr. Eduardo Montanha · Distrito de ${esc(D0.dist)}</span></div></header>
      <div class="ipg" style="--ch:${(142 / sem).toFixed(1)}mm">${["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"].map((x, i) => `<div class="ipw${i === 0 || i === 6 ? " fds" : ""}">${x}</div>`).join("")}${cel}</div>
      <footer><span>Igreja e horário do culto</span><span>${MESES[m]} · ${ANO_IT}</span></footer></section>`; }
  $("#printArea").innerHTML = `<div class="itpdf">${capa}${pags}</div>`;
  document.body.classList.add("pt", "pit");
  const fim = () => { document.body.classList.remove("pt", "pit"); window.removeEventListener("afterprint", fim); };
  window.addEventListener("afterprint", fim); setTimeout(() => window.print(), 200); }
$("#plnF").addEventListener("toggle", e => { const d = e.target; if (plnK !== "itinerario" || !d.dataset || d.dataset.itm === undefined) return; d.open ? itAbertos.add(+d.dataset.itm) : itAbertos.delete(+d.dataset.itm); }, true);
$("#plnF").addEventListener("change", e => { if (plnK !== "itinerario") return; const t = e.target, D0 = plnD;
  if (t.dataset.itd) { const a = D0.ajustes[t.dataset.itd] = Object.assign(D0.ajustes[t.dataset.itd] || {}, {ig: t.value}); delete a.h; }
  else if (t.dataset.ith) { D0.ajustes[t.dataset.ith] = Object.assign(D0.ajustes[t.dataset.ith] || {}, {h: t.value}); }
  else if (t.dataset.igk) { D0.igs[+t.dataset.igi][t.dataset.igk] = t.value; }
  else return;
  const ab = document.querySelector("#plnF details.itc"), aberto = ab && ab.open; itRender(); if (aberto) document.querySelector("#plnF details.itc").open = true; plnMudou(); });
$("#plnF").addEventListener("click", e => { if (plnK !== "itinerario") return; const t = e.target.closest("button"); if (!t) return; const D0 = plnD;
  if (t.dataset.itp) { D0.per = t.dataset.itp; itRender(); plnMudou(); }
  else if (t.dataset.itdia) { const k = t.dataset.itdia, L = D0.dias || ["sab", "qua", "dom"]; D0.dias = L.includes(k) ? (L.length > 1 ? L.filter(x => x !== k) : L) : DIAS.map(d => d[0]).filter(x => x === k || L.includes(x)); itRender(); plnMudou(); }
  else if (t.dataset.itt) { const g = D0.igs[+t.dataset.itt]; g.t = g.t === "I" ? "G" : "I"; itRender(); document.querySelector("#plnF details.itc").open = true; plnMudou(); }
  else if (t.dataset.itrs) { const a = D0.ajustes[t.dataset.itrs]; if (a) delete a.h; itRender(); plnMudou(); }
  else if (t.id === "itPdf") itPdf();
  else if (t.id === "itWa") window.open("https://wa.me/?text=" + encodeURIComponent(itTexto()), "_blank"); }, true);

/* ===== Meu Alvo: bloco rápido no painel (regra 4 estudos para 1 batismo; salvo na nuvem, modelo Plano) ===== */
const ALVO_R = 4;
let alD = LS.get("pe27plano:alvo") || {}, tAl = 0, alCarregado = false;
const alNum = v => Math.max(0, parseInt(v, 10) || 0);
const alSt = (t, ok) => { const e = $("#alSt"); e.textContent = t; e.classList.toggle("ok", !!ok); };
function alCalc() {
  const b = alNum(alD.batismo), e = alNum(alD.estudos), sug = b * ALVO_R, falta = Math.max(0, sug - e), proj = Math.floor(e / ALVO_R);
  $("#alS").textContent = sug.toLocaleString("pt-BR");
  $("#alP").style.width = (sug ? Math.min(100, e / sug * 100) : 0) + "%";
  $("#alI").textContent = !b ? "Digite o alvo de batismo" : falta ? `Faltam ${falta} · projeção de ${proj} batismo${proj === 1 ? "" : "s"}` : `Meta alcançada ✓ · projeção de ${proj} batismos`;
  $("#alvoR").textContent = b ? String(b) : "";
}
function alPreencher() { $("#alB").value = alD.batismo ?? ""; $("#alE").value = alD.estudos ?? ""; alCalc(); }
async function alSalvar() { alSt("Salvando…");
  try { const ent = {chave: "alvo", dados: JSON.stringify(alD), atualizadoEm: new Date().toISOString()};
    let r = await client.models.Plano.update(ent, {authMode: "userPool"});
    if (!r.data) r = await client.models.Plano.create(ent, {authMode: "userPool"});
    if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
    alSt("Salvo ✓", true);
  } catch (e) { console.error(e); alSt("Sem conexão: guardado neste aparelho."); } }
async function alCarregar() { if (alCarregado) return; alCarregado = true;
  try { const r = await client.models.Plano.get({chave: "alvo"}, {authMode: "userPool"}); if (r.data) { alD = js(r.data.dados) || {}; LS.set("pe27plano:alvo", alD); alPreencher(); } }
  catch (e) { console.error(e); alCarregado = false; } }
["alB", "alE"].forEach(id => $("#" + id).addEventListener("input", e => {
  alD[id === "alB" ? "batismo" : "estudos"] = e.target.value === "" ? "" : alNum(e.target.value); if (id === "alE") alD.estudosFonte = "manual";
  LS.set("pe27plano:alvo", alD); alCalc(); clearTimeout(tAl); alSt("Salvando…"); tAl = setTimeout(alSalvar, 700); }));
$("#alvoBtn").addEventListener("click", alCarregar);
alPreencher();

/* ===== Igrejas ANP e Minhas Igrejas (base: Agenda ANP 2026; contatos editáveis, salvos na nuvem, modelo Plano) ===== */
let MEU_DIST = "Ivaiporã";
const DEPTAIS = [["Walter Teixeira", "Presidente"], ["Wesley Reis", "Secretário e SVA"], ["Ronei Pereira", "Tesoureiro"], ["Edinaldo Juarez", "Ministerial e Min. da Família"], ["Antônio Carrafa", "Evangelismo e Missão Global"], ["Allysson Santiago", "Publicações e Espírito de Profecia"], ["Cláudia Graepp", "Min. da Criança e do Adolescente"], ["Ewert Guzman", "Mordomia Cristã e Min. da Saúde"], ["Wellington Graepp", "Min. Pessoal, Escola Sabatina e ASA"], ["Gilmara Lima", "AFAM"], ["Jederson Zukovski", "Jovens, Música, MAP, Comunicação e Universitários"], ["Ludmila Reis", "Recepção e Min. da Mulher"], ["Luiz Fernando", "Desbravadores e Aventureiros"], ["Vanessa Otaviano", "Educação Adventista e Liberdade Religiosa"], ["Antônio C. Maurici", "Coordenador da Novo Tempo"]];
const PAST0 = {[MEU_DIST]: {n: "Pr. Eduardo Montanha", f: "Pastor distrital"}};
let igD = LS.get("pe27plano:igrejas") || {}, tIg = 0, igCarregado = false;
igD.p = igD.p || {}; igD.i = igD.i || {};
const EMB = '<svg aria-hidden="true"><use href="#emb"/></svg>';
const SV = {
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>',
  wz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 15.5c-1-1.6-1.5-3.4-1-5.5C4 5.8 8 3.5 12.5 3.5 17.5 3.5 21 7 21 11.5c0 3.6-2.6 6.2-6 6.8"/><circle cx="8" cy="19" r="1.8"/><circle cx="15.5" cy="19" r="1.8"/><path d="M9.8 19h3.9"/></svg>',
  mp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.7-6 10-6 10z"/><circle cx="12" cy="11" r="2.3"/></svg>',
  in: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/></svg>'
};
const VOLTA = t => `<button type="button" class="igb" data-igv="voltar"><svg class="ic" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>${esc(t)}</button>`;
const igIcone = (attr, nome, sub) => `<button type="button" class="dep" ${attr}><span class="i m-ig">${EMB}</span>${esc(nome)}${sub ? `<span class="st">${esc(sub)}</span>` : ""}</button>`;
const soNum = v => String(v || "").replace(/\D/g, "");
const linkWa = v => { let n = soNum(v); if (!n) return ""; if (n.length <= 11) n = "55" + n; return "https://wa.me/" + n; };
const linkIg = v => { const h = String(v || "").trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/\/.*$/, ""); return h ? "https://instagram.com/" + h : ""; };
const pastor = (tipo, chave) => { const base = tipo === "dist" ? (PAST0[chave] || {n: "", f: "Pastor distrital"}) : (() => { const x = DEPTAIS.find(z => z[0] === chave) || [chave, ""]; return {n: "Pr. " + x[0], f: x[1]}; })();
  return Object.assign({}, base, igD.p[tipo + ":" + chave] || {}); };
function cardPastor(tipo, chave, titulo) { const P = pastor(tipo, chave), k = tipo + ":" + chave, wa = linkWa(P.w);
  return `<div class="pcd"><span class="lg">${EMB}</span><div><b>${esc(P.n || "Pastor a cadastrar")}</b><span>${esc(P.f || "")}${titulo ? " · " + esc(titulo) : ""}</span>${P.w ? `<span>${esc(P.w)}</span>` : ""}</div></div>
    ${wa ? `<div class="pcb"><a class="wa" href="${wa}" target="_blank" rel="noopener">${SV.wa}WhatsApp</a></div>` : ""}
    <details class="ped"><summary>✎ Editar contato</summary>
      <label>Nome</label><input data-pk="${esc(k)}" data-pc="n" value="${esc(P.n || "")}" placeholder="Pr. Nome Sobrenome">
      <label>WhatsApp</label><input data-pk="${esc(k)}" data-pc="w" type="tel" inputmode="tel" value="${esc(P.w || "")}" placeholder="(43) 99999-9999">
      <label>Função</label><input data-pk="${esc(k)}" data-pc="f" value="${esc(P.f || "")}" placeholder="Pastor distrital"></details>`; }
function cardIgreja(dist, nome) { const L = (DISTRITOS.find(d => d[0] === dist) || [, []])[1], g = L.find(x => x[0] === nome) || [nome, "I", 0], k = dist + "|" + nome, I = igD.i[k] || {};
  const q = I.e || `Igreja Adventista do Sétimo Dia ${nome}, ${dist}, Paraná`, insta = linkIg(I.g);
  return `<div class="pcd"><span class="lg">${EMB}</span><div><b>${esc(nome)}</b><span>${g[1] === "G" ? "Grupo" : "Igreja"} · Distrito de ${esc(dist)}${g[2] ? " · " + g[2] + " membros" : ""}</span>${I.g ? `<span>${esc(I.g.startsWith("@") ? I.g : "@" + I.g)}</span>` : ""}</div></div>
    <div class="pcb"><a class="wz" href="https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes" target="_blank" rel="noopener">${SV.wz}Waze</a><a class="mp" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}" target="_blank" rel="noopener">${SV.mp}Mapa</a>${insta ? `<a class="in" href="${insta}" target="_blank" rel="noopener">${SV.in}Instagram</a>` : ""}</div>
    <div class="pcv">${I.e ? esc(I.e) : "Localização pela busca do nome da igreja. Para ficar exata, cadastre o endereço."}</div>
    <details class="ped"><summary>✎ Editar igreja</summary>
      <label>Instagram</label><input data-ik="${esc(k)}" data-ic="g" value="${esc(I.g || "")}" placeholder="@iasdivaipora" autocapitalize="off">
      <label>Endereço</label><input data-ik="${esc(k)}" data-ic="e" value="${esc(I.e || "")}" placeholder="Rua, número, bairro, cidade"></details>`; }
const igPilha = {mig: [], iga: []};
function igRender(b) { const box = $("#" + b + "V"), st = igPilha[b][igPilha[b].length - 1]; let h = "";
  if (!st) {
    if (b === "mig") { const L = (DISTRITOS.find(d => d[0] === MEU_DIST) || [, []])[1];
      h = `<p class="sg">Distrito de ${esc(MEU_DIST)} · ${L.length}</p><div class="grid">${L.map((g, i) => igIcone(`style="--n:${i}" data-igr="${esc(MEU_DIST)}|${esc(g[0])}"`, g[0], g[1] === "G" ? "Grupo" : "")).join("")}</div>`; }
    else h = `<p class="sg">Distritos · ${DISTRITOS.length}</p><div class="grid">${DISTRITOS.map((d, i) => igIcone(`style="--n:${i}" data-igd="${esc(d[0])}"`, d[0], pastor("dist", d[0]).n.replace(/^Pr\.?\s*/, "") || "")).join("")}</div>`; // departamentais ficam só nos blocos Administração e Departamentos
  } else if (st.v === "dist") { const L = (DISTRITOS.find(d => d[0] === st.d) || [, []])[1];
    h = VOLTA("Distritos") + cardPastor("dist", st.d, "Distrito de " + st.d) + `<p class="sg mt">Igrejas do distrito · ${L.length}</p><div class="grid">${L.map((g, i) => igIcone(`style="--n:${i}" data-igr="${esc(st.d)}|${esc(g[0])}"`, g[0], g[1] === "G" ? "Grupo" : "")).join("")}</div>`; }
  else if (st.v === "dep") h = VOLTA("Departamentais") + cardPastor("dep", st.p, "");
  else if (st.v === "igreja") { const ant = igPilha[b][igPilha[b].length - 2]; h = VOLTA(ant ? "Distrito de " + ant.d : "Minhas Igrejas") + cardIgreja(st.d, st.n); }
  box.innerHTML = `<div class="igv">${h}</div>`; }
/* Agenda de contatos dos pastores (modelo Contato): o mesmo WhatsApp aparece em Igrejas ANP e no RCA. */
async function ctGravar(chave, c) { if (!client.models || !client.models.Contato || !chave) return;
  const ent = {chave, ...c, atualizadoEm: new Date().toISOString()}; Object.keys(ent).forEach(k => ent[k] === undefined && delete ent[k]);
  try { let r = await client.models.Contato.update(ent, {authMode: "userPool"}); if (!r.data) r = await client.models.Contato.create(ent, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message); } catch (e) { console.error(e); } }
async function ctListar() { if (!client.models || !client.models.Contato) return [];
  try { const r = await client.models.Contato.list({authMode: "userPool", limit: 1000}); return r.data || []; } catch (e) { console.error(e); return []; } }
const tCt = {};
async function igSalvar() {
  try { const ent = {chave: "igrejas", dados: JSON.stringify(igD), atualizadoEm: new Date().toISOString()};
    let r = await client.models.Plano.update(ent, {authMode: "userPool"});
    if (!r.data) r = await client.models.Plano.create(ent, {authMode: "userPool"});
    if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
  } catch (e) { console.error(e); } }
async function igCarregar() { if (igCarregado) return; igCarregado = true;
  try { const r = await client.models.Plano.get({chave: "igrejas"}, {authMode: "userPool"});
    if (r.data) { igD = js(r.data.dados) || {}; igD.p = igD.p || {}; igD.i = igD.i || {}; }
    let mudou = false; const CTS = await ctListar();
    if (client.models && client.models.Contato) Object.entries(igD.p).forEach(([k, P]) => { if (!/^(dist|dep):/.test(k) || !P || !P.w) return; const c = CTS.find(x => x.chave === k);
      if (!c || !c.whatsapp) { const B = pastor(...k.split(":")); ctGravar(k, {nome: B.n || undefined, funcao: B.f || undefined, whatsapp: P.w}); } }); // leva para a agenda o que já estava salvo antes
    CTS.forEach(c => { if (!/^(dist|dep):/.test(c.chave || "")) return; const P = igD.p[c.chave] = igD.p[c.chave] || {};
      if (c.whatsapp && !P.w) { P.w = c.whatsapp; mudou = true; } if (c.nome && !P.n) { P.n = c.nome; mudou = true; } });
    if (r.data || mudou) { LS.set("pe27plano:igrejas", igD); ["mig", "iga"].forEach(b => { if (!document.activeElement || !document.activeElement.closest("#" + b + "V")) igRender(b); }); } if (mudou) igSalvar(); }
  catch (e) { console.error(e); igCarregado = false; } }
for (const b of ["mig", "iga"]) {
  igRender(b);
  $("#" + b + "Btn").addEventListener("click", igCarregar);
  $("#" + b + "V").addEventListener("click", e => { const t = e.target.closest("[data-igd],[data-igp],[data-igr],[data-igv]"); if (!t) return; const P = igPilha[b];
    if (t.dataset.igv) P.pop();
    else if (t.dataset.igd) P.push({v: "dist", d: t.dataset.igd});
    else if (t.dataset.igp) P.push({v: "dep", p: t.dataset.igp});
    else { const [d, n] = t.dataset.igr.split("|"); P.push({v: "igreja", d, n}); }
    igRender(b); const sec = $("#" + b + "Sec"); if (sec.getBoundingClientRect().top < 0) sec.scrollIntoView({behavior: "smooth", block: "start"}); });
  $("#" + b + "V").addEventListener("input", e => { const t = e.target;
    if (t.dataset.pk) { (igD.p[t.dataset.pk] = igD.p[t.dataset.pk] || {})[t.dataset.pc] = t.value.trim(); const pk = t.dataset.pk; clearTimeout(tCt[pk]); tCt[pk] = setTimeout(() => { const P = pastor(...pk.split(":")); ctGravar(pk, {nome: P.n || "", funcao: P.f || "", whatsapp: P.w || ""}); }, 900); }
    else if (t.dataset.ik) (igD.i[t.dataset.ik] = igD.i[t.dataset.ik] || {})[t.dataset.ic] = t.value.trim();
    else return;
    LS.set("pe27plano:igrejas", igD); clearTimeout(tIg); tIg = setTimeout(igSalvar, 700); });
  $("#" + b + "V").addEventListener("change", e => { if (e.target.dataset.pk || e.target.dataset.ik) { const ab = true; igRender(b); const d = $("#" + b + "V details.ped"); if (d && ab) d.open = true; } });
}

/* ===== Estúdio do app: ambiente de rascunho com as mesmas telas, edição ao vivo e botão Publicar =====
   Layout salvo na nuvem (modelo Plano): "layout" = publicado (+ histórico), "layout-rascunho" = rascunho. */
const TEMAS = [
  ["Marinho", {c: "#1f3a6e", a: "#2dd4bf", bd: "#34507f"}], ["Oceano", {c: "#0f4c81", a: "#38bdf8", bd: "#3b6ea0"}], ["Vinho e ouro", {c: "#6b1d2f", a: "#c9a24b", bd: "#8a4553"}],
  ["Floresta", {c: "#1e5631", a: "#8bc34a", bd: "#4b7a5a"}], ["OneVoice", {c: "#3b1d6e", a: "#a78bfa", bd: "#5e4590"}], ["Grafite", {c: "#1f2937", a: "#38bdf8", bd: "#4b5563"}]];
const CORES = ["#1f3a6e", "#0f4c81", "#0e7490", "#1e5631", "#6b1d2f", "#b45309", "#3b1d6e", "#be185d", "#1f2937"];
const FONTES = [["Archivo Black", "Padrão"], ["Montserrat", "Montserrat"], ["Poppins", "Poppins"], ["Playfair Display", "Clássica"], ["Bebas Neue", "Bebas"]];
const ICN = {link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', nota: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M9 11h6M9 15h6"/>', estrela: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>', video: '<rect x="3.5" y="6" width="12" height="12" rx="2"/><path d="M15.5 10.5l5-3v9l-5-3z"/>', pessoas: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19.5c.5-3 2.8-5 5.5-5s5 2 5.5 5"/><circle cx="17" cy="9" r="2.4"/>', livro: '<path d="M4 5.5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20.5a2 2 0 0 1 2-2h13v2"/>', coracao: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>', musica: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'};
const svgI = k => `<svg class="ic" viewBox="0 0 24 24">${ICN[k] || ICN.link}</svg>`;
/* SVG vindo da IA: só formas geométricas, sem scripts, links ou estilos */
function limpaSvg(src) { const ok = {path: ["d"], circle: ["cx", "cy", "r"], rect: ["x", "y", "width", "height", "rx", "ry"], line: ["x1", "y1", "x2", "y2"], polyline: ["points"], polygon: ["points"], ellipse: ["cx", "cy", "rx", "ry"]};
  try { const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${src}</svg>`, "image/svg+xml"), out = [];
    doc.documentElement.querySelectorAll("*").forEach(el => { const t = el.tagName.toLowerCase(); if (!ok[t]) return;
      out.push(`<${t} ${ok[t].filter(a => el.hasAttribute(a)).map(a => `${a}="${String(el.getAttribute(a)).replace(/[^0-9a-zA-Z.,\s\-]/g, "")}"`).join(" ")}/>`); });
    return out.slice(0, 12).join(""); } catch (e) { return ""; } }
const EI = {mv: '<path d="M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01" stroke-width="3"/>', ed: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>', tam: '<rect x="3.5" y="6" width="7" height="12" rx="1.5"/><rect x="13.5" y="6" width="7" height="12" rx="1.5"/>', olho: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'};
const eic = k => `<svg class="ic" viewBox="0 0 24 24">${EI[k]}</svg>`;
const LYV = {tema: {}, ordem: [], b: {}, novos: []};
let LY = LS.get("pe27layout") || structuredClone(LYV), LYR = null, LYHist = [], EST = false, tLy = 0;
const blocosBase = () => [...$("#pBlocos").children].filter(e => e.id && !e.dataset.novo).map(e => e.id);
const nomeDe = el => { const b = el.querySelector(".agt b"); return b ? b.textContent : el.id; };
const fontesCarregadas = new Set(["Archivo Black"]);
function carregaFonte(f) { if (!f || fontesCarregadas.has(f)) return; fontesCarregadas.add(f);
  const l = document.createElement("link"); l.rel = "stylesheet"; l.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(f)}:wght@700;800&display=swap`; document.head.append(l); }
function blocoNovoHTML(n) { const cab = `<span class="agi">${svgI(n.ic)}</span><span class="agt"><b>${esc(n.nome || "Novo bloco")}</b></span>`;
  if (n.tipo === "imagem") return `<section class="card fer nbl nimg" id="${n.id}" data-novo="1">${n.img ? `<img src="${esc(n.img)}" alt="" loading="lazy">` : ""}<div class="agt nimt"><b>${esc(n.nome || "")}</b></div></section>`;
  if (n.tipo === "nota") return `<section class="card fer nbl" id="${n.id}" data-novo="1"><button type="button" class="agcard" aria-expanded="false">${cab}<svg class="ic agc" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button><div class="nbt" hidden>${esc(n.txt || "")}</div></section>`;
  return `<button type="button" class="card agcard" id="${n.id}" data-novo="1" data-url="${esc(n.url || "")}">${cab}<svg class="ic agc" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`; }
/* Textos editáveis: chave = caminho a partir do elemento com id mais próximo; só troca se o texto original ainda for o mesmo */
function caminho(el) { const fe = el.closest && el.closest("#pBlocos .fe"); if (fe && el.closest(".fn")) return "app:" + chaveApp(fe); const p = []; let x = el; while (x && !x.id && x.parentElement) { p.unshift([...x.parentElement.children].indexOf(x)); x = x.parentElement; } return x && x.id ? x.id + (p.length ? ">" + p.join(">") : "") : null; }
function achaCaminho(k) { if (k.startsWith("app:")) { const fe = [...document.querySelectorAll("#pBlocos .fe")].find(f => chaveApp(f) === k.slice(4)); return fe ? fe.querySelector(".fn") : null; } const [id, ...p] = k.split(">"); let x = document.getElementById(id); for (const n of p) { x = x && x.children[+n]; } return x || null; }
const DINAMICO = (location.hash === "#dev" ? "#hero, " : "") + "#migV, #igaV, #pGrid, #pGridA, #admL, #depL, #atdL, #acdN, #pTop, #pDet, #alvoG .als, #alvoR, #pInfo, #pDst, #estSh, #estBar, .tin";
function textosAplicar(L) { const T = L.txt || {};
  document.querySelectorAll("[data-txo]").forEach(e => { if (!T[e.dataset.txk]) { e.textContent = e.dataset.txo; delete e.dataset.txo; delete e.dataset.txk; } });
  for (const [k, v] of Object.entries(T)) { const e = achaCaminho(k); if (!e) continue; const orig = e.dataset.txo ?? e.textContent; if (orig.trim() !== (v.o || "").trim()) continue; e.dataset.txo = orig; e.dataset.txk = k; e.textContent = v.t; } }
function aplicarLayout(L) { const R = document.documentElement.style, T = L.tema || {};
  R.setProperty("--blue", T.c || ""); R.setProperty("--teal", T.a || ""); R.setProperty("--bd", T.bd || T.c || ""); R.setProperty("--rc", (T.r ?? 14) + "px");
  if (!T.c) ["--blue", "--teal", "--bd"].forEach(k => R.removeProperty(k));
  if (T.f && T.f !== "Archivo Black") { carregaFonte(T.f); R.setProperty("--ft", `"${T.f}"`); } else R.removeProperty("--ft");
  if (T.fb && T.fb !== "Archivo") { carregaFonte(T.fb); R.setProperty("--fb", `"${T.fb}"`); } else R.removeProperty("--fb");
  R.setProperty("--ts", T.ts || 1);
  const box = $("#pBlocos"); box.querySelectorAll("[data-novo]").forEach(e => e.remove());
  (L.novos || []).forEach(n => box.insertAdjacentHTML("beforeend", blocoNovoHTML(n)));
  const todos = [...box.children].filter(e => e.id), ordem = (L.ordem || []).filter(id => todos.some(e => e.id === id));
  todos.filter(e => !ordem.includes(e.id)).forEach(e => ordem.splice(Math.max(0, todos.indexOf(e)), 0, e.id));
  ordem.forEach(id => box.append($("#" + id)));
  todos.forEach(el => { if (!el.dataset.nomeOrig) { const b = el.querySelector(".agt b"); if (b) el.dataset.nomeOrig = b.textContent; }
    const c = (L.b || {})[el.id] || {}, b = el.querySelector(".agt b"), ag = el.querySelector(".agi");
    if (b) b.textContent = c.nome || el.dataset.nomeOrig || b.textContent;
    el.classList.toggle("meio", c.t === "meio"); el.classList.toggle("oculto", !!c.oculto);
    if (ag) { ag.classList.toggle("cx", !!c.cor); ag.style.setProperty("--cx", c.cor || "");
      if (ag.dataset.orig === undefined) ag.dataset.orig = ag.innerHTML;
      ag.innerHTML = c.svg ? `<svg class="ic" viewBox="0 0 24 24">${limpaSvg(c.svg)}</svg>` : ag.dataset.orig; }
  }); appsAplicar(L); textosAplicar(L); }
/* cliques dos blocos novos (funcionam também fora do Estúdio) */
$("#pBlocos").addEventListener("click", e => { const el = e.target.closest("[data-novo]"); if (!el) return;
  if (el.dataset.url) { if (!EST) window.open(el.dataset.url, "_blank"); return; }
  const bt = el.querySelector(".agcard"), on = bt.getAttribute("aria-expanded") !== "true"; bt.setAttribute("aria-expanded", on); el.querySelector(".nbt").hidden = !on; });
/* nuvem */
async function lyLer(chave) { if (!client.models.Layout) return null; const r = await client.models.Layout.get({chave}, {authMode: "userPool"}); return r.data ? js(r.data.dados) : null; }
async function lyGravar(chave, dados) { if (!client.models.Layout) throw new Error("Ambiente ainda sendo instalado na AWS");
  const ent = {chave, dados: JSON.stringify(dados), atualizadoEm: new Date().toISOString()};
  let r = await client.models.Layout.update(ent, {authMode: "userPool"}); if (!r.data) r = await client.models.Layout.create(ent, {authMode: "userPool"});
  if (r.errors && r.errors.length) throw new Error(r.errors[0].message); }
let lyUlt = 0;
async function lyAtualizar(forcar) { if (!forcar && Date.now() - lyUlt < 30000) return; lyUlt = Date.now();
  try { const d = await lyLer("layout"); if (d && d.atual) { const mudou = JSON.stringify(d.atual) !== JSON.stringify(LY); LY = d.atual; LYHist = d.hist || []; avisoAtualizacao(d.aviso); LS.set("pe27layout", LY); if (!EST && mudou) { aplicarLayout(LY); midiaRender(); } } } catch (e) { console.error(e); lyUlt = 0; } }
window.addEventListener("painel", () => { aplicarLayout(EST ? LYR : LY); midiaRender(); if (DEV && !EST) entrarEstudio(); else lyAtualizar(); });
/* tempo real: o app confere o layout publicado ao voltar para a tela e a cada minuto */
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && !$("#vPainel").hidden) lyAtualizar(); });
setInterval(() => { if (document.visibilityState === "visible" && !$("#vPainel").hidden && !EST) lyAtualizar(true); }, 60000);
aplicarLayout(LY);
/* interface do Estúdio */
const DI = {svp: '<path d="M12 3.5l1.7 4.6 4.6 1.7-4.6 1.7L12 16.1l-1.7-4.6-4.6-1.7 4.6-1.7z"/><path d="M18.3 15.2l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>', tema: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1 0 1.5-.7 1.5-1.5 0-.8-.6-1.1-.6-1.9 0-.8.7-1.3 1.5-1.3h1.8a3.8 3.8 0 0 0 3.8-3.8C20 6.9 16.4 3.5 12 3.5z"/><circle cx="7.7" cy="11" r="1"/><circle cx="10" cy="7.4" r="1"/><circle cx="14.4" cy="7.4" r="1"/>', bloco: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.8"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.8"/><path d="M17 14v6M14 17h6"/>', midia: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="M20.5 15.5l-4.6-4.6L7 19.5"/>', previa: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>', versoes: '<path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5V9h4.5"/><path d="M12 8v4.2l2.8 1.8"/>', desf: '<path d="M9 7L4.5 11.5 9 16"/><path d="M4.5 11.5H15a4.5 4.5 0 0 1 0 9h-2"/>', ref: '<path d="M15 7l4.5 4.5L15 16"/><path d="M19.5 11.5H9a4.5 4.5 0 0 0 0 9h2"/>', pub: '<path d="M12 16V4.5M7 9.5l5-5 5 5"/><path d="M4.5 15v3a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-3"/>'};
const dI = k => `<svg class="ic" viewBox="0 0 24 24">${DI[k]}</svg>`;
document.body.insertAdjacentHTML("beforeend", `<div id="estBar"><div class="eb-ur"><button type="button" data-eb="desf" aria-label="Desfazer" disabled>${dI("desf")}</button><button type="button" data-eb="ref" aria-label="Refazer" disabled>${dI("ref")}</button></div>
  <div class="eb-sc">${[...(DEV ? [["svp", "SVP"]] : []), ["tema", "Tema"], ["novo", "Bloco"], ["midia", "Mídia"], ["previa", "Prévia"], ["versoes", "Versões"]].map(([k, l]) => `<button type="button" data-eb="${k}">${dI(k === "novo" ? "bloco" : k)}<span>${l}</span></button>`).join("")}</div>
  <button type="button" class="pub" data-eb="publicar">${dI("pub")}<span>Implantar</span></button></div>
  <div id="estSh" aria-hidden="true"></div><div id="estToast"></div>`);
const toast = t => { const e = $("#estToast"); e.textContent = t; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 2200); };
let pilhaD = [], pilhaR = [], ultEstado = "";
const marcaUR = () => { const b = document.querySelector("[data-eb=desf]"), r = document.querySelector("[data-eb=ref]"); if (b) b.disabled = !pilhaD.length; if (r) r.disabled = !pilhaR.length; };
function desfazer() { if (!pilhaD.length) return; pilhaR.push(JSON.stringify(LYR)); LYR = JSON.parse(pilhaD.pop()); ultEstado = JSON.stringify(LYR); salvaRascunho(true); toast("Desfeito"); }
function refazer() { if (!pilhaR.length) return; pilhaD.push(JSON.stringify(LYR)); LYR = JSON.parse(pilhaR.pop()); ultEstado = JSON.stringify(LYR); salvaRascunho(true); toast("Refeito"); }
const salvaRascunho = (semHist) => { if (!semHist) { const agora = JSON.stringify(LYR); if (ultEstado && ultEstado !== agora) { pilhaD.push(ultEstado); pilhaD = pilhaD.slice(-60); pilhaR = []; } ultEstado = agora; } marcaUR(); midiaChave = ""; midiaRender(); const selId = gSel && gSel.id; aplicarLayout(LYR); if (selId && gSel) { gSel.querySelectorAll(".selp").forEach(x => x.remove()); gSel.insertAdjacentHTML("afterbegin", PILULA); } LS.set("pe27layout-r", LYR); clearTimeout(tLy); tLy = setTimeout(() => lyGravar("rascunho", LYR).catch(console.error), 800); };
const sh = html => { const e = $("#estSh"); e.innerHTML = html; e.classList.add("on"); e.setAttribute("aria-hidden", "false"); };
const fechaSh = () => { $("#estSh").classList.remove("on"); $("#estSh").setAttribute("aria-hidden", "true"); document.querySelectorAll("#pBlocos>.sel").forEach(x => x.classList.remove("sel")); };
let ORDEM0 = [];
async function entrarEstudio() { ORDEM0 = [...$("#pBlocos").children].filter(e => e.id && !e.dataset.novo).map(e => e.id); EST = true; document.body.classList.add("est");
  LYR = LS.get("pe27layout-r") || structuredClone(LY);
  try { const r = await lyLer("rascunho"); if (r) LYR = r; } catch (e) { console.error(e); }
  LYR.b = LYR.b || {}; LYR.novos = LYR.novos || []; LYR.tema = LYR.tema || {}; LYR.midia = LYR.midia || []; if (!LYR.ordem || !LYR.ordem.length) LYR.ordem = [...$("#pBlocos").children].filter(e => e.id).map(e => e.id);
  ultEstado = JSON.stringify(LYR); aplicarLayout(LYR); midiaChave = ""; midiaRender(); document.body.classList.add("devamb"); toast("Ambiente do Desenvolvedor · segure um bloco para editar"); }
function sairEstudio() { EST = false; document.body.classList.remove("est"); fechaSh(); aplicarLayout(LY); }
const swatches = (sel, attr) => `<div class="esw">${CORES.map(c => `<button type="button" style="background:${c}" data-${attr}="${c}" aria-pressed="${c === sel}" aria-label="${c}"></button>`).join("")}<input type="color" data-${attr}c value="${sel || "#1f3a6e"}" aria-label="Outra cor"></div>`;
function shTema() { const T = LYR.tema;
  sh(`<h3>Tema do app</h3><label class="l">Modelos prontos</label><div class="etm">${TEMAS.map(([n, t]) => `<button type="button" data-tm="${n}" aria-pressed="${(T.c || "#1f3a6e") === t.c}"><i><b style="background:${t.c}"></b><b style="background:${t.a}"></b></i>${n}</button>`).join("")}</div>
    <label class="l">Cor principal</label>${swatches(T.c, "tc")}
    <label class="l">Cor de destaque</label><div class="esw">${["#2dd4bf", "#38bdf8", "#c9a24b", "#8bc34a", "#a78bfa", "#f472b6", "#f59e0b"].map(c => `<button type="button" style="background:${c}" data-ta="${c}" aria-pressed="${c === (T.a || "#2dd4bf")}"></button>`).join("")}</div>
    <label class="l">Letra dos títulos</label><div class="eop">${FONTES.map(([f, n]) => `<button type="button" data-tf="${f}" style="font-family:'${f}'" aria-pressed="${(T.f || "Archivo Black") === f}">${n}</button>`).join("")}</div>
    <label class="l">Letra do texto</label><div class="eop">${[["Archivo", "Padrão"], ["Inter", "Inter"], ["Montserrat", "Montserrat"], ["Lora", "Clássica"]].map(([f, n]) => `<button type="button" data-tfb="${f}" style="font-family:'${f}'" aria-pressed="${(T.fb || "Archivo") === f}">${n}</button>`).join("")}</div>
    <label class="l">Tamanho dos títulos</label><div class="eop">${[[.9, "Pequeno"], [1, "Médio"], [1.12, "Grande"]].map(([v, n]) => `<button type="button" data-tts="${v}" aria-pressed="${(T.ts || 1) === v}">${n}</button>`).join("")}</div>
    <label class="l">Cantos dos blocos · <span id="trV">${T.r ?? 14}px</span></label><input type="range" min="4" max="28" step="2" value="${T.r ?? 14}" data-tr>
    <div class="eac"><button type="button" data-sh="padrao">Voltar ao padrão</button><button type="button" class="p" data-sh="ok">Pronto</button></div>`);
  FONTES.forEach(([f]) => carregaFonte(f)); ["Inter", "Montserrat", "Lora"].forEach(carregaFonte); }
function shBloco(id) { const el = $("#" + id), c = LYR.b[id] = LYR.b[id] || {}, n = LYR.novos.find(x => x.id === id); el.classList.add("sel");
  sh(`<h3>${esc(nomeDe(el))}</h3>
    ${n && n.tipo === "link" ? `<label class="l">Link</label><input type="url" data-bu="${id}" value="${esc(n.url || "")}" placeholder="https://">` : ""}
    ${n && n.tipo === "nota" ? `<label class="l">Texto</label><textarea data-bt="${id}">${esc(n.txt || "")}</textarea>` : ""}
    <label class="l">Cor do ícone</label>${swatches(c.cor, "bc")}
    <div class="elk">${n ? `<button type="button" data-sh="apagar" data-id="${id}">Apagar bloco</button>` : (c.nome || c.svg || c.cor ? `<button type="button" data-sh="restaura" data-id="${id}">Voltar ao original</button>` : "")}</div>`);
  $("#estSh").dataset.id = id; }
function shNovo() { sh(`<h3>Novo bloco</h3><div class="etm"><button type="button" data-nv="link"><i>${svgI("link")}</i>Atalho para link</button><button type="button" data-nv="nota"><i>${svgI("nota")}</i>Nota que abre</button></div><div class="eac"><button type="button" data-sh="ok">Cancelar</button></div>`); }
function shVersoes() { sh(`<h3>Versões publicadas</h3>${LYHist.length ? LYHist.map((h, i) => `<div class="evr"><span>${new Date(h.em).toLocaleString("pt-BR", {day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"})}</span><button type="button" data-vr="${i}">Trazer para o rascunho</button></div>`).join("") : `<p class="hint">Ainda não há versões anteriores. Elas aparecem aqui a cada publicação.</p>`}
  <div class="eac"><button type="button" data-sh="descartar">Descartar rascunho</button><button type="button" class="p" data-sh="ok">Fechar</button></div>`); }
/* Implantar alterações: resumo do que mudou, mensagem personalizada aos ambientes e aprovação antes de publicar */
function resumoMudancas() { const A = LY || {}, B = LYR || {}, L = []; const dif = (x, y) => JSON.stringify(x || {}) !== JSON.stringify(y || {});
  const tl = t => Object.fromEntries(Object.entries(t || {}).filter(([, v]) => v !== undefined && v !== "")); if (dif(tl(A.tema), tl(B.tema))) L.push("Tema (cores, letras, cantos)");
  const ids = new Set([...Object.keys(A.b || {}), ...Object.keys(B.b || {})]); let nb = 0; ids.forEach(k => { if (dif((A.b || {})[k], (B.b || {})[k])) nb++; }); if (nb) L.push(`${nb} bloco(s) ajustado(s)`);
  const ord0 = (A.ordem && A.ordem.length ? A.ordem : ORDEM0).filter(k => (B.ordem || []).includes(k)); if (JSON.stringify(ord0) !== JSON.stringify((B.ordem || []).filter(k => ord0.includes(k)))) L.push("Ordem dos blocos");
  const arr = (x, y) => JSON.stringify(x || []) !== JSON.stringify(y || []);
  if (arr(A.novos, B.novos)) L.push("Blocos novos");
  if (dif(A.txt, B.txt)) L.push(`Textos (${Object.keys(B.txt || {}).length} editado(s))`);
  if (dif(A.carr, B.carr)) L.push("Carrossel (artes, ordem, links)");
  if (arr(A.midia, B.midia)) L.push("Mídia do carrossel");
  return L; }
function publicar() { const L = resumoMudancas(); $("#estSh").dataset.id = "";
  sh(`<h3>Implantar alterações</h3>${L.length ? `<label class="l">O que muda</label><ul class="imu">${L.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : `<p class="hint">Nenhuma diferença em relação ao que está publicado.</p>`}
    <label class="l">Ambientes que recebem</label><div class="eop"><button type="button" aria-pressed="true" disabled>App dos pastores</button><button type="button" aria-pressed="true" disabled>Dev</button><button type="button" aria-pressed="true" disabled>RCA</button></div>
    <label class="l">Mensagem aos usuários (aparece ao abrir o app)</label><textarea id="impMsg" placeholder="Ex.: Atualizamos o visual do painel. Confira os novos blocos!">${L.length ? "Atualizamos o app: " + L.join(", ").toLowerCase() + "." : ""}</textarea>
    <label class="ck imc"><input type="checkbox" id="impAv" checked> <span>Mostrar a mensagem aos usuários</span></label>
    <div class="eac"><button type="button" data-sh="ok">Cancelar</button><button type="button" class="p" id="impGo"${L.length ? "" : " disabled"}>Aprovar e implantar</button></div>`); }
$("#estSh").addEventListener("click", async e => { if (e.target.id !== "impGo") return; const b = e.target, msg = $("#impMsg").value.trim(), av = $("#impAv").checked;
  b.disabled = true; b.textContent = "Implantando…";
  try { const em = new Date().toISOString(), hist = [{em, cfg: LY}].concat(LYHist).slice(0, 10), aviso = av && msg ? {texto: msg, em} : null;
    await lyGravar("layout", {atual: LYR, hist, aviso}); LY = structuredClone(LYR); LYHist = hist; LS.set("pe27layout", LY); fechaSh(); toast("Implantado ✓ · todos os ambientes já recebem"); }
  catch (x) { console.error(x); b.disabled = false; b.textContent = "Aprovar e implantar"; toast("Não foi possível implantar. Confira a internet."); } });
/* Aviso de atualização nos ambientes (uma vez por implantação) */
function avisoAtualizacao(av) { if (!av || !av.texto || EST) return; try { if (localStorage.getItem("pe27aviso") === av.em) return; localStorage.setItem("pe27aviso", av.em); } catch (e) { return; }
  const d = document.createElement("div"); d.className = "avup"; d.innerHTML = `<b>✦ App atualizado</b><span>${esc(av.texto)}</span><button type="button" aria-label="Fechar">×</button>`;
  document.body.append(d); requestAnimationFrame(() => d.classList.add("on")); const fecha = () => { d.classList.remove("on"); setTimeout(() => d.remove(), 400); };
  d.querySelector("button").onclick = fecha; setTimeout(fecha, 9000); }
$("#estBar").addEventListener("click", e => { const b = e.target.closest("[data-eb]"); if (!b) return; const a = b.dataset.eb;
  if (a === "desf") desfazer(); else if (a === "ref") refazer(); else if (a === "svp") shSvp(); else if (a === "tema") shTema(); else if (a === "novo") shNovo(); else if (a === "versoes") shVersoes(); else if (a === "midia") shMidia(); else if (a === "previa") { document.body.classList.toggle("prev"); b.classList.toggle("on"); toast(document.body.classList.contains("prev") ? "Prévia: como o pastor vai ver" : "Edição"); } else if (a === "publicar") publicar(); });
$("#estSh").addEventListener("click", e => { const t = e.target.closest("button"); if (!t) return; const d = t.dataset, T = LYR.tema, id = $("#estSh").dataset.id, c = id ? (LYR.b[id] = LYR.b[id] || {}) : null, n = id ? LYR.novos.find(x => x.id === id) : null;
  if (d.tm) { Object.assign(T, TEMAS.find(x => x[0] === d.tm)[1]); salvaRascunho(); shTema(); }
  else if (d.tc) { T.c = d.tc; T.bd = d.tc; salvaRascunho(); shTema(); }
  else if (d.ta) { T.a = d.ta; salvaRascunho(); shTema(); }
  else if (d.tf) { T.f = d.tf; salvaRascunho(); shTema(); }
  else if (d.tfb) { T.fb = d.tfb; salvaRascunho(); shTema(); }
  else if (d.tts) { T.ts = +d.tts; salvaRascunho(); shTema(); }
  else if (d.bc) { c.cor = d.bc; salvaRascunho(); shBloco(id); }
  else if (d.bt2) { c.t = d.bt2; salvaRascunho(); shBloco(id); }
  else if (d.bi && n) { n.ic = d.bi; salvaRascunho(); shBloco(id); }
  else if (d.nv) { const nid = "nb" + Date.now().toString(36); LYR.novos.push({id: nid, tipo: d.nv, nome: d.nv === "link" ? "Novo atalho" : "Nova nota", ic: d.nv, url: "", txt: ""}); LYR.ordem.unshift(nid); salvaRascunho(); shBloco(nid); $("#" + nid).scrollIntoView({behavior: "smooth", block: "center"}); }
  else if (d.vr !== undefined) { LYR = structuredClone(LYHist[+d.vr].cfg); LYR.b = LYR.b || {}; LYR.novos = LYR.novos || []; LYR.tema = LYR.tema || {}; LYR.ordem = LYR.ordem || []; salvaRascunho(); fechaSh(); toast("Versão trazida para o rascunho"); }
  else if (d.sh === "ok") fechaSh();
  else if (d.sh === "padrao") { LYR.tema = {}; salvaRascunho(); shTema(); }
  else if (d.sh === "restaura") { delete c.nome; delete c.svg; delete c.cor; salvaRascunho(); shBloco(id); }
  else if (d.sh === "apagar") { LYR.novos = LYR.novos.filter(x => x.id !== d.id); LYR.ordem = LYR.ordem.filter(x => x !== d.id); delete LYR.b[d.id]; salvaRascunho(); fechaSh(); }
  else if (d.sh === "descartar") { LYR = structuredClone(LY); LYR.b = LYR.b || {}; LYR.novos = LYR.novos || []; LYR.tema = LYR.tema || {}; LYR.ordem = LYR.ordem && LYR.ordem.length ? LYR.ordem : [...$("#pBlocos").children].filter(e => e.id).map(e => e.id); salvaRascunho(); fechaSh(); toast("Rascunho igual ao app publicado"); } });
$("#estSh").addEventListener("input", e => { const t = e.target, d = t.dataset, id = $("#estSh").dataset.id;
  if (d.tcc !== undefined) { LYR.tema.c = LYR.tema.bd = t.value; salvaRascunho(); }
  else if (d.bcc !== undefined) { (LYR.b[id] = LYR.b[id] || {}).cor = t.value; salvaRascunho(); }
  else if (d.tr !== undefined) { LYR.tema.r = +t.value; $("#trV").textContent = t.value + "px"; salvaRascunho(); }
  else if (d.bn) { (LYR.b[d.bn] = LYR.b[d.bn] || {}).nome = t.value; const n = LYR.novos.find(x => x.id === d.bn); if (n) n.nome = t.value; salvaRascunho(); }
  else if (d.bu) { LYR.novos.find(x => x.id === d.bu).url = t.value.trim(); salvaRascunho(); }
  else if (d.bt) { LYR.novos.find(x => x.id === d.bt).txt = t.value; salvaRascunho(); } });
document.addEventListener("click", e => { if (!$("#estSh").classList.contains("on")) return; if (!e.target.closest("#estSh, #estBar, .selp")) fechaSh(); }, true);
/* ===== Gestos do Ambiente do Desenvolvedor =====
   Segurar o bloco: ele "levanta" e pode ser arrastado. Soltou sem arrastar: fica selecionado.
   Selecionado: tocar no título edita o texto; tocar no ícone abre o gerador de ícones; a pílula tem largura, esconder e mais. */
const PILULA = `<div class="selp"><button type="button" data-sp="larg" aria-label="Largura"><svg class="ic" viewBox="0 0 24 24"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg></button><button type="button" data-sp="olho" aria-label="Mostrar ou esconder"><svg class="ic" viewBox="0 0 24 24">${EI.olho}</svg></button><button type="button" data-sp="mais" aria-label="Mais opções"><svg class="ic" viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/></svg></button></div>`;
let gSel = null, gArr = null, gTimer = 0, gX = 0, gY = 0, gEngole = false;
const blocoDe = t => t && t.closest && t.closest("#pBlocos>[id]");
function selecionar(el) { desselecionar(); gSel = el; el.classList.add("sel"); el.insertAdjacentHTML("afterbegin", PILULA); }
function desselecionar() { if (!gSel) return; const ti = document.querySelector(".tin"); if (ti) ti.blur(); gSel.classList.remove("sel"); gSel.querySelectorAll(".selp").forEach(x => x.remove()); gSel = null; }
function gInicio(el, x, y) { if (!EST || document.body.classList.contains("prev")) return; gX = x; gY = y; clearTimeout(gTimer);
  gTimer = setTimeout(() => { gArr = el; selecionar(el); el.classList.add("vivo"); gEngole = true; if (navigator.vibrate) navigator.vibrate(12); }, 380); }
function gMove(x, y, ev) { if (gArr) { if (ev && ev.cancelable) ev.preventDefault(); const box = $("#pBlocos");
    const alvo = [...box.children].find(z => z !== gArr && z.id && (() => { const r = z.getBoundingClientRect(); return y > r.top && y < r.bottom && x > r.left - 6 && x < r.right + 6; })());
    if (alvo) { const r = alvo.getBoundingClientRect(), depois = alvo.classList.contains("meio") && gArr.classList.contains("meio") && Math.abs(r.top - gArr.getBoundingClientRect().top) < 8 ? x > r.left + r.width / 2 : y > r.top + r.height / 2; alvo[depois ? "after" : "before"](gArr); }
    if (y > innerHeight - 110) scrollBy(0, 9); else if (y < 130) scrollBy(0, -9); return; }
  if (Math.abs(x - gX) + Math.abs(y - gY) > 9) clearTimeout(gTimer); }
function gFim() { clearTimeout(gTimer); if (gEngole) setTimeout(() => { gEngole = false; }, 350); if (!gArr) return; gArr.classList.remove("vivo"); gArr = null; LYR.ordem = [...$("#pBlocos").children].filter(z => z.id).map(z => z.id); salvaRascunho(); }
$("#pBlocos").addEventListener("touchstart", e => { const el = blocoDe(e.target); if (el && e.touches.length === 1 && !e.target.closest(".selp")) gInicio(el, e.touches[0].clientX, e.touches[0].clientY); }, {passive: true});
document.addEventListener("touchmove", e => { if (gTimer || gArr) gMove(e.touches[0].clientX, e.touches[0].clientY, e); }, {passive: false});
document.addEventListener("touchend", gFim); document.addEventListener("touchcancel", gFim);
$("#pBlocos").addEventListener("mousedown", e => { const el = blocoDe(e.target); if (el && !e.target.closest(".selp")) gInicio(el, e.clientX, e.clientY); });
document.addEventListener("mousemove", e => { if (gArr || gTimer) gMove(e.clientX, e.clientY, e); });
document.addEventListener("mouseup", gFim);
$("#pBlocos").addEventListener("contextmenu", e => { if (EST) e.preventDefault(); });
/* segurar um texto fora dos blocos (topo, títulos) edita; segurar uma arte do carrossel seleciona */
let hT = 0, hX = 0, hY = 0, hEngole = false;
const segura = (alvo, x, y, acao) => { hX = x; hY = y; clearTimeout(hT); hT = setTimeout(() => { hT = 0; hEngole = true; setTimeout(() => hEngole = false, 700); if (navigator.vibrate) navigator.vibrate(12); acao(alvo); }, 420); };
const solta = (x, y) => { if (hT && (x === undefined || Math.abs(x - hX) + Math.abs(y - hY) > 9)) { clearTimeout(hT); hT = 0; } };
function alvoSegurar(t) { if (!EST || document.body.classList.contains("prev") || blocoDe(t)) return null;
  const sl = t.closest && t.closest("#pDst .ds"); if (sl) return [sl, slideSel];
  const tx = textoEditavel(t); return tx ? [tx, editaTexto] : null; }
document.addEventListener("touchstart", e => { const a = e.touches.length === 1 && alvoSegurar(e.target); if (a) segura(a[0], e.touches[0].clientX, e.touches[0].clientY, a[1]); }, {passive: true});
document.addEventListener("touchmove", e => solta(e.touches[0].clientX, e.touches[0].clientY), {passive: true});
document.addEventListener("touchend", () => { clearTimeout(hT); hT = 0; });
document.addEventListener("mousedown", e => { const a = alvoSegurar(e.target); if (a) segura(a[0], e.clientX, e.clientY, a[1]); });
document.addEventListener("mousemove", e => { if (hT) solta(e.clientX, e.clientY); });
document.addEventListener("mouseup", () => { clearTimeout(hT); hT = 0; });
document.addEventListener("click", e => { if (hEngole) { hEngole = false; e.preventDefault(); e.stopPropagation(); return; }
  if (!EST || document.body.classList.contains("prev")) return;
  const a = e.target.closest && e.target.closest("#pDst a.ds, #pDst .ds a"); if (a && !e.target.closest(".dsp")) e.preventDefault();
  const add = e.target.closest && e.target.closest("#pDst .ds.add"); if (add) { e.preventDefault(); shMidia(); }
  const sp = e.target.closest && e.target.closest(".dsp [data-ds]"); if (sp) { e.preventDefault(); e.stopPropagation(); slideAcao(sp.dataset.ds); return; }
  if (slideAtual && !e.target.closest("#pDst .sel, #estSh")) slideDesel(); }, true);
document.addEventListener("contextmenu", e => { if (EST && e.target.closest && e.target.closest("#pDst, .hero")) e.preventDefault(); });
/* cliques no ambiente de edição */
document.addEventListener("click", e => { if (!EST || document.body.classList.contains("prev")) return;
  if (gEngole) { gEngole = false; e.preventDefault(); e.stopPropagation(); return; }
  if (e.target.closest("#estSh, #estBar")) return;
  const el = blocoDe(e.target);
  if (gSel && el !== gSel) { desselecionar(); if (el) { e.preventDefault(); e.stopPropagation(); } return; }
  if (!gSel || el !== gSel) return;
  e.preventDefault(); e.stopPropagation();
  const sp = e.target.closest("[data-sp]"), c = LYR.b[el.id] = LYR.b[el.id] || {};
  if (sp) { if (sp.dataset.sp === "larg") { c.t = c.t === "meio" ? "cheio" : "meio"; salvaRascunho(); }
    else if (sp.dataset.sp === "olho") { c.oculto = !c.oculto; salvaRascunho(); toast(c.oculto ? "Escondido para o pastor" : "Visível para o pastor"); }
    else shBloco(el.id); return; }
  const feI = e.target.closest(".fe .fi"); if (feI) { shIconeApp(feI.closest(".fe")); return; }
  if (e.target.closest(".agi")) { shIcone(el.id); return; }
  const tt = e.target.closest(".agt b"); if (tt) { editaTitulo(el, tt); return; }
  const tx = textoEditavel(e.target); if (tx) editaTexto(tx); }, true);
/* edição do título: caixa de texto exatamente sobre o título (funciona dentro de botões e no iPhone) */
function textoEditavel(t) { if (!t || t.nodeType !== 1 || t.childElementCount || !t.textContent.trim() || t.closest("input, textarea, select, svg, " + DINAMICO)) return null;
  return t.closest("#vPainel, .hero") ? t : null; }
function editaTexto(t) { const k = caminho(t); if (!k) return toast("Este texto é automático e não pode ser editado aqui");
  const r = t.getBoundingClientRect(), cs = getComputedStyle(t), inp = document.createElement("input");
  inp.className = "tin"; inp.value = t.textContent; inp.setAttribute("enterkeyhint", "done");
  Object.assign(inp.style, {left: Math.max(8, r.left - 6) + "px", top: r.top - 6 + "px", width: Math.min(innerWidth - 16, Math.max(r.width + 40, 180)) + "px", height: r.height + 12 + "px", font: cs.font, letterSpacing: cs.letterSpacing, textTransform: cs.textTransform, color: cs.color});
  document.body.append(inp); inp.focus({preventScroll: true}); inp.select();
  let feito = false; const fim = ok => { if (feito) return; feito = true; const v = inp.value.trim(); setTimeout(() => inp.remove(), 0); if (!ok) return;
    const orig = t.dataset.txo ?? t.textContent; LYR.txt = LYR.txt || {};
    if (!v || v === orig.trim()) delete LYR.txt[k]; else LYR.txt[k] = {t: v, o: orig.trim()}; salvaRascunho(); };
  inp.addEventListener("keydown", x => { if (x.key === "Enter") { x.preventDefault(); fim(true); } else if (x.key === "Escape") fim(false); });
  inp.addEventListener("blur", () => fim(true)); setTimeout(() => addEventListener("scroll", () => inp.blur(), {once: true, passive: true}), 600); }
function editaTitulo(el, tt) { const r = tt.getBoundingClientRect(), cs = getComputedStyle(tt), inp = document.createElement("input");
  inp.className = "tin"; inp.value = tt.textContent; inp.setAttribute("enterkeyhint", "done");
  Object.assign(inp.style, {left: r.left - 6 + "px", top: r.top - 6 + "px", width: Math.max(r.width + 40, 160) + "px", height: r.height + 12 + "px", font: cs.font, letterSpacing: cs.letterSpacing, textTransform: cs.textTransform, color: cs.color});
  document.body.append(inp); inp.focus({preventScroll: true}); inp.select();
  let feito = false; const fim = ok => { if (feito) return; feito = true; const nome = inp.value.trim(); setTimeout(() => inp.remove(), 0); if (!ok) return;
    const c = LYR.b[el.id] = LYR.b[el.id] || {}, n = LYR.novos.find(x => x.id === el.id);
    if (nome && nome !== (el.dataset.nomeOrig || "")) c.nome = nome; else delete c.nome; if (n) n.nome = nome || n.nome; salvaRascunho(); };
  inp.addEventListener("keydown", k => { if (k.key === "Enter") { k.preventDefault(); fim(true); } else if (k.key === "Escape") fim(false); });
  inp.addEventListener("blur", () => fim(true)); setTimeout(() => addEventListener("scroll", () => inp.blur(), {once: true, passive: true}), 600); }
/* Gerador de ícones: biblioteca + IA */
function shIcone(id) { const el = $("#" + id), c = LYR.b[id] = LYR.b[id] || {}, atual = el.querySelector(".agi").innerHTML;
  sh(`<h3>Ícone · ${esc(nomeDe(el))}</h3><div class="icp"><span class="agi${c.cor ? " cx" : ""}" style="--cx:${c.cor || ""}">${atual}</span>
      <form class="icg" id="icF"><input type="text" id="icT" placeholder="Descreva o ícone: ex. gota de batismo" autocomplete="off"><button type="submit">✦ Gerar</button></form></div>
    <p class="hint" id="icS"></p>
    <label class="l">Biblioteca</label><div class="icb">${Object.keys(ICN).map(k => `<button type="button" data-icl="${k}">${svgI(k)}</button>`).join("")}</div>
    <label class="l">Cor do fundo</label>${swatches(c.cor, "bc")}
    <div class="eac"><button type="button" data-icor>Ícone original</button><button type="button" class="p" data-sh="ok">Pronto</button></div>`);
  $("#estSh").dataset.id = id; }
$("#estSh").addEventListener("submit", async e => { if (e.target.id !== "icF") return; e.preventDefault(); const id = $("#estSh").dataset.id, t = $("#icT").value.trim(); if (!t) return;
  $("#icS").textContent = "Gerando com o Motor SVP…";
  try { if (!client.queries || !client.queries.motorSvp) throw new Error("o Motor SVP ainda não foi ligado na AWS");
    const r = await client.queries.motorSvp({mensagens: JSON.stringify([{papel: "eu", texto: `Crie somente um ícone (sem ações) para o bloco "${nomeDe($("#" + id))}": ${t}`}]), layout: JSON.stringify(LYR), blocos: JSON.stringify(svpBlocos())}, {authMode: "userPool"});
    const d = js(r.data) || {}; if (!d.icone || !d.icone.svg) throw new Error("a IA não devolveu ícone, tente descrever de outro jeito");
    (LYR.b[id] = LYR.b[id] || {}).svg = limpaSvg(d.icone.svg); salvaRascunho(); shIcone(id); $("#icS").textContent = "✓ " + (d.resposta || "Ícone aplicado.");
  } catch (x) { console.error(x); $("#icS").textContent = "Não deu: " + x.message; } });
$("#estSh").addEventListener("click", e => { const t = e.target.closest("[data-icl],[data-icor]"); if (!t) return; const id = $("#estSh").dataset.id, c = LYR.b[id] = LYR.b[id] || {};
  if (t.dataset.icl) c.svg = ICN[t.dataset.icl]; else delete c.svg; salvaRascunho(); shIcone(id); });
/* Mídia: imagens próprias no carrossel (qualquer imagem, com link opcional) */
const MURL = {};
async function midiaUrl(path) { if (MURL[path]) return MURL[path]; const r = await getUrl({path, options: {expiresIn: 3600 * 24 * 6}}); return (MURL[path] = r.url.toString()); }
var MID_HTML = [], midiaChave = "";
async function midiaRender() { const L = ((EST ? LYR : LY) || {}).midia || [], chave = JSON.stringify(L); if (chave === midiaChave) return; midiaChave = chave;
  const out = []; for (const m of L) { try { const u = await midiaUrl(m.path); out.push(`<a class="ds art mid" data-path="${esc(m.path)}" ${m.url ? `href="${esc(m.url)}" target="_blank" rel="noopener"` : ""}><img class="bg" src="${esc(u)}" alt="" aria-hidden="true"><img class="fg" src="${esc(u)}" alt="${esc(m.t || "")}">${m.url ? `<span class="cap" aria-hidden="true"><i>Abrir</i></span>` : ""}</a>`); } catch (e) { console.error(e); } }
  MID_HTML = out; if (!$("#vPainel").hidden || EST) destaques(); }
function shMidia() { const L = LYR.midia = LYR.midia || [];
  sh(`<h3>Mídia do carrossel</h3><p class="hint">Suas imagens entram primeiro no carrossel do painel. Toque em Publicar para o pastor ver.</p>
    <div class="mdl">${L.map((m, i) => `<div class="mdi"><img data-mdp="${esc(m.path)}" alt=""><div><input type="url" data-mdu="${i}" value="${esc(m.url || "")}" placeholder="Link ao tocar (opcional)"><button type="button" data-mdx="${i}">Remover</button></div></div>`).join("")}</div>
    <label class="mdn"><input type="file" accept="image/*" id="mdF" hidden><span>＋ Enviar imagem</span></label><p class="hint" id="mdS"></p>
    <div class="eac"><button type="button" data-sh="ok" class="p" style="grid-column:1/-1">Pronto</button></div>`);
  document.querySelectorAll("#estSh [data-mdp]").forEach(async im => { try { im.src = await midiaUrl(im.dataset.mdp); } catch (e) {} }); }
$("#estSh").addEventListener("change", async e => { if (e.target.id !== "mdF" || !e.target.files[0]) return; const f = e.target.files[0];
  if (f.size > 8e6) { $("#mdS").textContent = "Imagem muito grande (máximo 8 MB)."; return; }
  $("#mdS").textContent = "Enviando…";
  try { const path = `midia/${Date.now()}-${f.name.normalize("NFD").replace(/[^\w.]+/g, "-")}`; await uploadData({path, data: f, options: {contentType: f.type}}).result;
    (LYR.midia = LYR.midia || []).unshift({path, url: ""}); salvaRascunho(); midiaRender(); shMidia(); }
  catch (x) { console.error(x); $("#mdS").textContent = "Não foi possível enviar agora."; } });
$("#estSh").addEventListener("click", e => { const t = e.target.closest("[data-mdx]"); if (!t) return; LYR.midia.splice(+t.dataset.mdx, 1); salvaRascunho(); midiaRender(); shMidia(); });
$("#estSh").addEventListener("input", e => { const t = e.target; if (t.dataset.mdu === undefined) return; LYR.midia[+t.dataset.mdu].url = t.value.trim(); LS.set("pe27layout-r", LYR); clearTimeout(tLy); tLy = setTimeout(() => lyGravar("rascunho", LYR).catch(console.error), 800); });

/* ===== Motor SVP: chat de IA do Estúdio (diretor de arte; edita o rascunho, cria ícones e imagens) ===== */
const svpStorageKey = DEV ? "pe27svp" : "pe27svp-painel";
let SVP = LS.get(svpStorageKey) || [], svpOcupado = false;
const svpBlocos = () => [...$("#pBlocos").children].filter(e => e.id).map(e => ({id: e.id, nome: nomeDe(e)}));
function svpAplicar(r) { const feitos = []; if (!LYR) return feitos;
  for (const a of r.acoes || []) { const c = a.id ? (LYR.b[a.id] = LYR.b[a.id] || {}) : null, n = a.id ? LYR.novos.find(x => x.id === a.id) : null;
    if (a.tipo === "tema") { ["c", "a", "f", "r"].forEach(k => { if (a[k] !== undefined) LYR.tema[k] = a[k]; }); if (a.c) LYR.tema.bd = a.c; feitos.push("tema"); }
    else if (a.tipo === "renomear" && c) { c.nome = a.nome; if (n) n.nome = a.nome; feitos.push("nome"); }
    else if (a.tipo === "tamanho" && c) { c.t = a.t; feitos.push("tamanho"); }
    else if (a.tipo === "ocultar" && c) { c.oculto = !!a.oculto; feitos.push(a.oculto ? "escondeu" : "mostrou"); }
    else if (a.tipo === "cor_icone" && c) { c.cor = a.cor; feitos.push("cor"); }
    else if (a.tipo === "ordem" && Array.isArray(a.ids)) { LYR.ordem = a.ids; feitos.push("ordem"); }
    else if (a.tipo === "novo_bloco") { const id = "nb" + Date.now().toString(36) + feitos.length; LYR.novos.push({id, tipo: a.bloco === "nota" ? "nota" : "link", nome: a.nome || "Novo bloco", ic: a.bloco === "nota" ? "nota" : "link", url: a.url || "", txt: a.txt || ""}); LYR.ordem.unshift(id); feitos.push("novo bloco"); }
    else if (a.tipo === "icone_no_bloco" && c && r.icone && r.icone.svg) { c.svg = limpaSvg(r.icone.svg); feitos.push("ícone"); } }
  if (feitos.length) salvaRascunho(); return feitos; }
function svpMsgHTML(m, i) { if (m.papel === "eu") return `<div class="sv eu">${esc(m.texto)}</div>`;
  const ic = m.icone && m.icone.svg ? limpaSvg(m.icone.svg) : "";
  return `<div class="sv ia"><p>${esc(m.texto)}</p>${m.feitos && m.feitos.length ? `<small class="svf">✓ No rascunho: ${esc(m.feitos.join(", "))}</small>` : ""}
    ${ic ? `<div class="svi"><span><svg class="ic" viewBox="0 0 24 24">${ic}</svg></span><span><svg class="ic" viewBox="0 0 24 24">${ic}</svg></span>${DEV ? `<select data-svic="${i}" aria-label="Usar ícone no bloco"><option value="">Usar este ícone em…</option>${svpBlocos().map(b => `<option value="${esc(b.id)}">${esc(b.nome)}</option>`).join("")}</select>` : ""}</div>` : ""}
    ${m.imagem && m.imagem.url ? `<div class="svm"><img src="${esc(m.imagem.url)}" alt=""><div>${DEV ? `<button type="button" data-svim="${i}">Criar bloco com a imagem</button>` : ""}<a href="${esc(m.imagem.url)}" target="_blank" rel="noopener">Abrir</a></div></div>` : ""}
    ${m.imagem && m.imagem.erro ? `<small class="svf er">${esc(m.imagem.erro)}</small>` : ""}</div>`; }
let SVP_LIG = null;
async function svpStatus() { try { if (!client.queries || !client.queries.motorSvp) return (SVP_LIG = false);
    const r = await client.queries.motorSvp({acao: "status"}, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
    SVP_LIG = !!(js(r.data) || {}).ligado; } catch (e) { console.error(e); SVP_LIG = false; }
  const d = $("#svpD"); if (d) d.classList.toggle("on", SVP_LIG); if ($("#svL")) shSvp(); return SVP_LIG; }
const svpChaveHTML = () => SVP_LIG !== false ? "" : !DEV ? `<p class="hint">O motor precisa ser configurado no Ambiente do Desenvolvedor.</p>` : `<form class="svk" id="svK"><b>Ligar o Motor SVP</b><p>Cole a chave da Anthropic (começa com <i>sk-ant-</i>). A da fal.ai é opcional e libera as imagens. As chaves vão direto para o cofre da AWS e nunca voltam para o app.</p>
  <input id="svKa" type="password" autocomplete="off" placeholder="Chave da Anthropic" required><input id="svKf" type="password" autocomplete="off" placeholder="Chave da fal.ai (opcional)"><button type="submit">Ligar</button></form>`;
function shSvp() { $("#estSh").dataset.id = ""; if (SVP_LIG === null) { SVP_LIG = undefined; svpStatus(); }
  sh(`<h3>Motor SVP <small class="svs">diretor de arte com IA</small></h3>${svpChaveHTML()}<div class="svl" id="svL">${SVP.length ? SVP.map(svpMsgHTML).join("") : `<div class="sv ia"><p>Olá, pastor! Peça o que quiser: "deixe o painel mais sofisticado", "crie um ícone de batismo para o Meu Alvo", "gere um banner da Semana Santa". ${DEV ? "As mudanças de layout vão para o rascunho." : "O painel permite conversar com o motor e gerar ícones e imagens."}</p></div>`}${svpOcupado ? `<div class="sv ia dig"><i></i><i></i><i></i></div>` : ""}</div>
    <div class="svc">${["Deixe mais sofisticado", "Crie um ícone para…", "Gere uma imagem de…", "Sugira uma nova ordem"].map(t => `<button type="button" data-svq="${t}">${t}</button>`).join("")}</div>
    <form class="svx" id="svF"><textarea id="svT" rows="1" placeholder="Fale com o SVP…"></textarea><button type="submit" aria-label="Enviar"><svg class="ic" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></form>
    ${SVP.length ? `<button type="button" class="svz" data-svlimpa>Nova conversa</button>` : ""}`);
  const L = $("#svL"); L.scrollTop = L.scrollHeight; }
async function svpEnviar(texto) { if (!texto.trim() || svpOcupado) return;
  SVP.push({papel: "eu", texto: texto.trim()}); svpOcupado = true; shSvp();
  try { if (!client.queries || !client.queries.motorSvp) throw new Error("O Motor SVP ainda não foi ligado na AWS.");
    const r = await client.queries.motorSvp({mensagens: JSON.stringify(SVP.map(m => ({papel: m.papel, texto: m.texto}))), layout: JSON.stringify(DEV ? LYR : LY), blocos: JSON.stringify(svpBlocos())}, {authMode: "userPool"});
    if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
    const d = js(r.data) || {}; if (d.semChave) { SVP_LIG = false; SVP.push({papel: "svp", texto: DEV ? "Configure a chave acima e repita o pedido." : "Configure o motor no Ambiente do Desenvolvedor e repita o pedido."}); throw 0; }
    SVP_LIG = true; const feitos = DEV ? svpAplicar(d) : [];
    SVP.push({papel: "svp", texto: d.resposta || "Feito.", icone: d.icone || null, imagem: d.imagem || null, feitos});
  } catch (e) { if (e !== 0) { console.error(e); SVP.push({papel: "svp", texto: "Não consegui falar com o motor agora: " + e.message}); } }
  svpOcupado = false; SVP = SVP.slice(-30); LS.set(svpStorageKey, SVP); if ($("#svL")) shSvp(); }
$("#estSh").addEventListener("submit", async e => { if (!DEV || e.target.id !== "svK") return; e.preventDefault(); const b = e.target.querySelector("button"); b.disabled = true; b.textContent = "Ligando…";
  try { const r = await client.queries.motorSvp({acao: "chaves", anthropic: $("#svKa").value, fal: $("#svKf").value}, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
    SVP_LIG = !!(js(r.data) || {}).ligado; toast(SVP_LIG ? "Motor SVP ligado ✓" : "Não ligou"); const d = $("#svpD"); if (d) d.classList.toggle("on", SVP_LIG); shSvp(); }
  catch (x) { console.error(x); b.disabled = false; b.textContent = "Ligar"; toast(x.message || "Não foi possível ligar agora"); } });
$("#estSh").addEventListener("submit", e => { if (e.target.id !== "svF") return; e.preventDefault(); const t = $("#svT").value; $("#svT").value = ""; svpEnviar(t); });
$("#estSh").addEventListener("keydown", e => { if (e.target.id === "svT" && e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#svF").requestSubmit(); } });
$("#estSh").addEventListener("click", e => { const t = e.target.closest("[data-svq],[data-svim],[data-svlimpa]"); if (!t) return;
  if (t.dataset.svq) { const x = $("#svT"); x.value = t.dataset.svq.replace("…", " "); x.focus(); }
  else if (t.dataset.svim !== undefined) { const m = SVP[+t.dataset.svim], id = "nb" + Date.now().toString(36); LYR.novos.push({id, tipo: "imagem", nome: "", img: m.imagem.url}); LYR.ordem.unshift(id); salvaRascunho(); toast("Bloco com imagem criado no rascunho"); }
  else if (t.dataset.svlimpa !== undefined) { SVP = []; LS.set(svpStorageKey, SVP); shSvp(); } });
$("#estSh").addEventListener("change", e => { const t = e.target; if (t.dataset.svic === undefined || !t.value) return; const m = SVP[+t.dataset.svic];
  (LYR.b[t.value] = LYR.b[t.value] || {}).svg = limpaSvg(m.icone.svg); salvaRascunho(); toast("Ícone aplicado no rascunho"); t.value = ""; });

/* ===== Carrossel (propagandas) editável: ordem, esconder, trocar imagem, link e novas artes ===== */
function chaveSlide(el) { if (el.classList.contains("mid")) return "mid:" + (el.dataset.path || ""); const h = el.getAttribute("href") || (el.querySelector("a[href]") || {}).getAttribute?.("href") || "";
  const cls = ["mo", "c0", "c1", "c2", "c3"].find(c => el.classList.contains(c)) || "art"; const t = (el.querySelector("h3") || {}).textContent || el.getAttribute("aria-label") || "";
  return cls + ":" + (cls === "art" || cls === "mo" || cls === "c0" ? h || t : cls); }
function carrosselAplicar(box) { const C = ((EST ? LYR : LY) || {}).carr || {}; const L = [...box.querySelectorAll(".ds")];
  L.forEach(el => { el.dataset.k = chaveSlide(el); const im = (C.img || {})[el.dataset.k], ln = (C.link || {})[el.dataset.k];
    if (im && MURL[im]) { const href = ln || el.getAttribute("href") || ""; const n = document.createElement("a"); n.className = "ds art mid troc"; n.dataset.k = el.dataset.k; if (href) { n.href = href; n.target = "_blank"; n.rel = "noopener"; }
      n.innerHTML = `<img class="bg" src="${esc(MURL[im])}" alt="" aria-hidden="true"><img class="fg" src="${esc(MURL[im])}" alt="">${href ? `<span class="cap" aria-hidden="true"><i>Abrir</i></span>` : ""}`; el.replaceWith(n); }
    else if (im) midiaUrl(im).then(() => destaques()).catch(console.error);
    else if (ln && el.tagName === "A") el.href = ln; });
  const ord = C.ordem || []; [...box.querySelectorAll(".ds")].sort((a, z) => { const ia = ord.indexOf(a.dataset.k), iz = ord.indexOf(z.dataset.k); return (ia < 0 ? 999 : ia) - (iz < 0 ? 999 : iz); }).forEach(x => box.append(x));
  box.querySelectorAll(".ds").forEach(x => { if ((C.oc || {})[x.dataset.k]) { if (EST && !document.body.classList.contains("prev")) x.classList.add("oc"); else x.remove(); } });
  if (EST && !document.body.classList.contains("prev")) box.insertAdjacentHTML("beforeend", `<div class="ds add" role="button" tabindex="0"><span>${dI("midia")}</span><b>Adicionar arte</b><small>Toque para enviar uma imagem</small></div>`); }
let slideAtual = null;
const PSL = `<div class="dsp"><button type="button" data-ds="esq" aria-label="Mover para a esquerda"><svg class="ic" viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button type="button" data-ds="img" aria-label="Trocar imagem">${dI("midia")}</button><button type="button" data-ds="link" aria-label="Link"><svg class="ic" viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg></button><button type="button" data-ds="olho" aria-label="Esconder">${dI("previa")}</button><button type="button" data-ds="dir" aria-label="Mover para a direita"><svg class="ic" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button></div>`;
function slideSel(el) { if (el.classList.contains("add")) return; slideDesel(); slideAtual = el.dataset.k; el.classList.add("sel"); el.insertAdjacentHTML("beforeend", PSL); }
function slideDesel() { document.querySelectorAll("#pDst .ds.sel").forEach(x => { x.classList.remove("sel"); x.querySelectorAll(".dsp").forEach(p => p.remove()); }); slideAtual = null; }
function slideAcao(a) { const k = slideAtual; if (!k) return; const C = LYR.carr = LYR.carr || {}; C.oc = C.oc || {}; C.img = C.img || {}; C.link = C.link || {};
  const box = $("#pDst"), ks = [...box.querySelectorAll(".ds:not(.add)")].map(x => x.dataset.k), i = ks.indexOf(k);
  if (a === "esq" || a === "dir") { const j = a === "esq" ? i - 1 : i + 1; if (j < 0 || j >= ks.length) return; [ks[i], ks[j]] = [ks[j], ks[i]]; C.ordem = ks; }
  else if (a === "olho") { C.oc[k] = !C.oc[k]; toast(C.oc[k] ? "Arte escondida para o pastor" : "Arte visível"); }
  else if (a === "img") { const f = document.createElement("input"); f.type = "file"; f.accept = "image/*";
    f.onchange = async () => { const file = f.files[0]; if (!file) return; toast("Enviando imagem…");
      try { const path = `midia/${Date.now()}-${file.name.normalize("NFD").replace(/[^\w.]+/g, "-")}`; await uploadData({path, data: file, options: {contentType: file.type}}).result; await midiaUrl(path);
        C.img[k] = path; salvaRascunho(); destaques(); toast("Imagem trocada no rascunho"); } catch (x) { console.error(x); toast("Não foi possível enviar agora"); } };
    f.click(); return; }
  else if (a === "link") { const atual = C.link[k] || ($(`#pDst [data-k="${CSS.escape(k)}"]`) || {}).getAttribute?.("href") || ""; const v = prompt("Link ao tocar na arte (deixe vazio para tirar):", atual); if (v === null) return; if (v.trim()) C.link[k] = v.trim(); else delete C.link[k]; }
  salvaRascunho(); destaques(); const el = $(`#pDst [data-k="${CSS.escape(k)}"]`); if (el) { slideSel(el); el.scrollIntoView({behavior: "smooth", inline: "center", block: "nearest"}); } }

/* ===== LGPD: termo versionado, Validação de login e Minhas visitas (dados só do dono) ===== */
const TERMO0 = {v: "1.0", t: `TERMO DE USO E PRIVACIDADE · PLANEJAMENTO 2027

1. Finalidade. Este app organiza, em um só lugar, informações públicas da Associação (agenda, igrejas, materiais) e os dados que VOCÊ mesmo registra ou envia (alvos, itinerário, visitas pastorais).

2. Seus dados são só seus. Visitas, alvos e relatórios que você enviar ficam ligados à sua conta. Ninguém mais tem acesso: nem o Ambiente do Desenvolvedor, nem o RCA, nem a empresa que fornece o app.

3. Sistemas oficiais (ACMS, 7Me, Minha ES). O app não pede, não guarda e não usa sua senha desses sistemas. Você entra neles com o seu próprio login, no site oficial, e decide o que exportar e enviar para cá.

4. Controle de acessos (RCA). O RCA autoriza quem pode usar o app (e-mail, função, área e validade) e registra cada liberação. O RCA não vê seus dados.

5. Seus direitos (LGPD, Lei 13.709/2018). Você pode consultar, corrigir, baixar e apagar seus dados a qualquer momento, e retirar este aceite.

6. Validação. O aceite é confirmado por um código enviado ao seu e-mail e fica registrado com a versão do termo, a data e o seu e-mail.`};
let TERMO = TERMO0, SISTEMAS = [], ACEITE = null, VISITAS = [], visCarregado = false;
const dtBR = d => new Date(d).toLocaleString("pt-BR", {day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit"});
async function cfgLer(k) { try { if (!client.models.Config) return null; const r = await client.models.Config.get({chave: k}, {authMode: "userPool"}); return r.data ? js(r.data.dados) : null; } catch (e) { console.error(e); return null; } }
async function valCarregar() {
  const t = await cfgLer("termo"); if (t && t.v) TERMO = t; const sb = await cfgLer("sistemas"); SISTEMAS = Array.isArray(sb) ? sb : [];
  try { if (client.models.Aceite) { const r = await client.models.Aceite.list({authMode: "userPool"}); ACEITE = (r.data || []).filter(x => x.versao === TERMO.v).sort((a, z) => (z.aceitoEm || "").localeCompare(a.aceitoEm || ""))[0] || null; } } catch (e) { console.error(e); }
  valRender(); visRender(); }
let valPasso = "ler";
/* Termo com tipografia: título, seções numeradas com o tema em destaque e parágrafos respirando */
function termoHTML() { const L = String(TERMO.t || "").split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);
  return `<div class="tm">${L.map((p, i) => { if (i === 0 && !/^\d+\./.test(p)) return `<h4 class="tm-h">${esc(p)}</h4>`;
    const m = p.match(/^(\d+)\.\s*([^.]+)\.\s*([\s\S]*)$/); return m ? `<section class="tm-s"><span class="tm-n">${m[1]}</span><div><b>${esc(m[2])}</b><p>${esc(m[3])}</p></div></section>` : `<p>${esc(p)}</p>`; }).join("")}</div>`; }
function valRender() { const box = $("#valV"); if (!box) return; $("#valR").textContent = ""; const vi = document.querySelector("#valSec .agi"); if (vi) { vi.classList.toggle("vselo", !!ACEITE); vi.classList.toggle("vpend", !ACEITE); }
  if (ACEITE) { const d = new Date(ACEITE.aceitoEm);
    box.innerHTML = `<div class="vok"><span class="vok-s meta"><svg viewBox="0 0 24 24"><path class="sb" d="M12.00 0.65 L12.30 0.69 L12.59 0.81 L12.87 0.99 L13.13 1.23 L13.38 1.49 L13.62 1.76 L13.85 2.01 L14.08 2.23 L14.31 2.39 L14.55 2.49 L14.81 2.52 L15.09 2.50 L15.39 2.42 L15.72 2.32 L16.06 2.21 L16.41 2.10 L16.75 2.03 L17.09 2.01 L17.40 2.06 L17.67 2.17 L17.91 2.35 L18.10 2.60 L18.25 2.90 L18.37 3.24 L18.45 3.59 L18.52 3.94 L18.60 4.27 L18.69 4.57 L18.81 4.83 L18.97 5.03 L19.17 5.19 L19.43 5.31 L19.73 5.40 L20.06 5.48 L20.41 5.55 L20.76 5.63 L21.10 5.75 L21.40 5.90 L21.65 6.09 L21.83 6.32 L21.94 6.60 L21.99 6.91 L21.97 7.25 L21.90 7.59 L21.79 7.94 L21.68 8.28 L21.58 8.61 L21.50 8.91 L21.48 9.19 L21.51 9.45 L21.61 9.69 L21.77 9.92 L21.99 10.15 L22.24 10.38 L22.51 10.62 L22.77 10.87 L23.01 11.13 L23.19 11.41 L23.31 11.70 L23.35 12.00 L23.31 12.30 L23.19 12.59 L23.01 12.87 L22.77 13.13 L22.51 13.38 L22.24 13.62 L21.99 13.85 L21.77 14.08 L21.61 14.31 L21.51 14.55 L21.48 14.81 L21.50 15.09 L21.58 15.39 L21.68 15.72 L21.79 16.06 L21.90 16.41 L21.97 16.75 L21.99 17.09 L21.94 17.40 L21.83 17.67 L21.65 17.91 L21.40 18.10 L21.10 18.25 L20.76 18.37 L20.41 18.45 L20.06 18.52 L19.73 18.60 L19.43 18.69 L19.17 18.81 L18.97 18.97 L18.81 19.17 L18.69 19.43 L18.60 19.73 L18.52 20.06 L18.45 20.41 L18.37 20.76 L18.25 21.10 L18.10 21.40 L17.91 21.65 L17.67 21.83 L17.40 21.94 L17.09 21.99 L16.75 21.97 L16.41 21.90 L16.06 21.79 L15.72 21.68 L15.39 21.58 L15.09 21.50 L14.81 21.48 L14.55 21.51 L14.31 21.61 L14.08 21.77 L13.85 21.99 L13.62 22.24 L13.38 22.51 L13.13 22.77 L12.87 23.01 L12.59 23.19 L12.30 23.31 L12.00 23.35 L11.70 23.31 L11.41 23.19 L11.13 23.01 L10.87 22.77 L10.62 22.51 L10.38 22.24 L10.15 21.99 L9.92 21.77 L9.69 21.61 L9.45 21.51 L9.19 21.48 L8.91 21.50 L8.61 21.58 L8.28 21.68 L7.94 21.79 L7.59 21.90 L7.25 21.97 L6.91 21.99 L6.60 21.94 L6.33 21.83 L6.09 21.65 L5.90 21.40 L5.75 21.10 L5.63 20.76 L5.55 20.41 L5.48 20.06 L5.40 19.73 L5.31 19.43 L5.19 19.17 L5.03 18.97 L4.83 18.81 L4.57 18.69 L4.27 18.60 L3.94 18.52 L3.59 18.45 L3.24 18.37 L2.90 18.25 L2.60 18.10 L2.35 17.91 L2.17 17.68 L2.06 17.40 L2.01 17.09 L2.03 16.75 L2.10 16.41 L2.21 16.06 L2.32 15.72 L2.42 15.39 L2.50 15.09 L2.52 14.81 L2.49 14.55 L2.39 14.31 L2.23 14.08 L2.01 13.85 L1.76 13.62 L1.49 13.38 L1.23 13.13 L0.99 12.87 L0.81 12.59 L0.69 12.30 L0.65 12.00 L0.69 11.70 L0.81 11.41 L0.99 11.13 L1.23 10.87 L1.49 10.62 L1.76 10.38 L2.01 10.15 L2.23 9.92 L2.39 9.69 L2.49 9.45 L2.52 9.19 L2.50 8.91 L2.42 8.61 L2.32 8.28 L2.21 7.94 L2.10 7.59 L2.03 7.25 L2.01 6.91 L2.06 6.60 L2.17 6.32 L2.35 6.09 L2.60 5.90 L2.90 5.75 L3.24 5.63 L3.59 5.55 L3.94 5.48 L4.27 5.40 L4.57 5.31 L4.83 5.19 L5.03 5.03 L5.19 4.83 L5.31 4.57 L5.40 4.27 L5.48 3.94 L5.55 3.59 L5.63 3.24 L5.75 2.90 L5.90 2.60 L6.09 2.35 L6.33 2.17 L6.60 2.06 L6.91 2.01 L7.25 2.03 L7.59 2.10 L7.94 2.21 L8.28 2.32 L8.61 2.42 L8.91 2.50 L9.19 2.52 L9.45 2.49 L9.69 2.39 L9.92 2.23 L10.15 2.01 L10.38 1.76 L10.62 1.49 L10.87 1.23 L11.13 0.99 L11.41 0.81 L11.70 0.69Z"/><path class="sc" d="M7.6 12.3l3 3 5.8-6.4"/></svg></span>
      <b class="vok-t">Acesso validado</b><span class="vok-l"></span>
      <dl class="vok-d"><div><dt>Termo</dt><dd>Versão ${esc(ACEITE.versao)}</dd></div><div><dt>Aceito em</dt><dd>${d.toLocaleDateString("pt-BR")} · ${d.toLocaleTimeString("pt-BR", {hour: "2-digit", minute: "2-digit"})}</dd></div><div><dt>E-mail</dt><dd>${esc(ACEITE.email || "")}</dd></div></dl></div>
      <details class="vtm"><summary>Ler o termo</summary>${termoHTML()}</details>`; return; }
  box.innerHTML = `<div class="tmv"><span>Termo LGPD</span><span>versão ${esc(TERMO.v)}</span></div>${termoHTML()}
    ${valPasso === "ler" ? `<label class="ck"><input type="checkbox" id="valCk"> <span>Li e aceito o termo de uso e privacidade, versão ${esc(TERMO.v)}.</span></label><button type="button" class="send" id="valEnv" disabled>Enviar código para o meu e-mail</button>`
    : `<p class="hint" style="margin-top:14px">Digite o código de 6 números que enviamos para o seu e-mail.</p><div class="cod"><input id="valCod" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"></div><button type="button" class="send" id="valOk">Confirmar e validar</button><button type="button" class="ghost" id="valRe">Reenviar código</button>`}
    <p class="hint" id="valS"></p>`; }
$("#valV")?.addEventListener("change", e => { if (e.target.id === "valCk") $("#valEnv").disabled = !e.target.checked; });
$("#valV")?.addEventListener("click", async e => { const t = e.target.closest("button"); if (!t) return; const st = m => { const x = $("#valS"); if (x) x.textContent = m; };
  try {
    if (t.id === "valEnv" || t.id === "valRe") { t.disabled = true; st("Enviando código…"); await comPrazo(sendUserAttributeVerificationCode({userAttributeKey: "email"})); valPasso = "codigo"; valRender(); $("#valS").textContent = "Código enviado. Confira também o spam."; $("#valCod").focus(); }
    else if (t.id === "valOk") { const cd = $("#valCod").value.trim(); if (cd.length < 6) return st("Digite os 6 números do código."); t.disabled = true; st("Validando…");
      await comPrazo(confirmUserAttribute({userAttributeKey: "email", confirmationCode: cd}));
      const at = await fetchUserAttributes(); const ent = {versao: TERMO.v, email: at.email || "", aceitoEm: new Date().toISOString(), dispositivo: navigator.userAgent.slice(0, 180)};
      const r = await client.models.Aceite.create(ent, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
      ACEITE = r.data || ent; valPasso = "ler"; valRender(); visRender(); toastApp("Acesso validado ✓"); }
  } catch (x) { console.error(x); t.disabled = false; st(x.name === "CodeMismatchException" ? "Código incorreto." : x.name === "ExpiredCodeException" ? "Código vencido. Toque em Reenviar." : x.name === "Prazo" ? "A conexão demorou. Tente de novo." : "Não foi possível agora. Tente de novo."); } });
const toastApp = t => { let e = $("#estToast"); if (!e) { e = document.createElement("div"); e.id = "estToast"; document.body.append(e); } e.textContent = t; e.classList.add("on"); setTimeout(() => e.classList.remove("on"), 2200); };
/* Minhas visitas */
const TIPOS_V = ["Visita", "Estudo bíblico", "Aconselhamento", "Batismo", "Enfermo", "Família"];
async function visCarregar() { if (visCarregado || !ACEITE) return; visCarregado = true;
  try { const r = await client.models.Visita.list({authMode: "userPool", limit: 1000}); VISITAS = (r.data || []).sort((a, z) => (z.data || "").localeCompare(a.data || "")); } catch (e) { console.error(e); visCarregado = false; } visRender(); }
function visRender() { eqSis(); const box = $("#visV"); if (!box) return; $("#visR").textContent = ACEITE && VISITAS.length ? String(VISITAS.length) : "";
  if (!ACEITE) { box.innerHTML = `<div class="trava">🔒 Para abrir suas visitas, valide seu acesso no bloco <b>Validação de login</b>. É rápido: aceite o termo e confirme o código do e-mail.</div>`; return; }
  const igs = ((DISTRITOS.find(d => d[0] === MEU_DIST) || [, []])[1]).map(g => g[0]);
  box.innerHTML = cruzHTML() + `${SISTEMAS.length ? `<p class="sg">Sistemas oficiais · entre com o seu login</p><div class="sis">${SISTEMAS.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener"><i>${esc((x.nome || "?").slice(0, 2).toUpperCase())}</i>${esc(x.nome)}</a>`).join("")}</div>` : ""}
    <p class="sg">Registrar visita</p><form class="vf" id="visF"><input class="w" id="vfP" placeholder="Pessoa ou família" required><select id="vfI"><option value="">Igreja</option>${igs.map(n => `<option>${esc(n)}</option>`).join("")}</select><input id="vfD" type="date" value="${new Date().toISOString().slice(0, 10)}"><select id="vfT" class="w">${TIPOS_V.map(t => `<option>${t}</option>`).join("")}</select><input class="w" id="vfO" placeholder="Observação (opcional)"><button type="submit" class="send w" style="margin-top:2px">Salvar visita</button></form>
    <div class="imp"><label><input type="file" id="visImp" accept=".csv,text/csv,text/plain" hidden>Importar relatório (CSV)</label></div><p class="hint">Exportou do ACMS? Salve como CSV com colunas: pessoa; igreja; data; tipo. Fica só na sua conta.</p>
    <div class="vl">${VISITAS.slice(0, 60).map(v => { const d = v.data ? new Date(v.data + "T12:00:00") : null; return `<div class="vi"><time>${d ? `<span>${d.getDate()}</span>${MESES_C[d.getMonth()]}` : "—"}</time><div><b>${esc(v.pessoa)}</b><small>${esc([v.tipo, v.igreja, v.obs].filter(Boolean).join(" · "))}</small></div><button type="button" data-vx="${esc(v.id)}" aria-label="Apagar">×</button></div>`; }).join("") || `<p class="hint">Nenhuma visita ainda.</p>`}</div>`; }
$("#visV")?.addEventListener("submit", async e => { if (e.target.id !== "visF") return; e.preventDefault(); const ent = {pessoa: $("#vfP").value.trim(), igreja: $("#vfI").value, data: $("#vfD").value || null, tipo: $("#vfT").value, obs: $("#vfO").value.trim(), origem: "manual"}; if (!ent.pessoa) return;
  try { const r = await client.models.Visita.create(ent, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message); VISITAS.unshift(r.data); VISITAS.sort((a, z) => (z.data || "").localeCompare(a.data || "")); visRender(); toastApp("Visita salva"); } catch (x) { console.error(x); toastApp("Não foi possível salvar agora"); } });
$("#visV")?.addEventListener("click", async e => { const t = e.target.closest("[data-vx]"); if (!t || !confirm("Apagar esta visita?")) return;
  try { await client.models.Visita.delete({id: t.dataset.vx}, {authMode: "userPool"}); VISITAS = VISITAS.filter(v => v.id !== t.dataset.vx); visRender(); } catch (x) { console.error(x); } });
function lerCsv(txt) { const L = txt.replace(/^﻿/, "").split(/\r?\n/).filter(l => l.trim()); if (!L.length) return []; const sep = (L[0].match(/;/g) || []).length >= (L[0].match(/,/g) || []).length ? ";" : ",";
  const cel = l => l.split(sep).map(c => c.trim().replace(/^"|"$/g, "")); let cab = cel(L[0]).map(c => c.toLowerCase()); const temCab = cab.some(c => /pessoa|nome|igreja|data|tipo/.test(c));
  const idx = n => cab.findIndex(c => c.includes(n)); const ix = temCab ? {p: Math.max(idx("pessoa"), idx("nome")), i: idx("igreja"), d: idx("data"), t: idx("tipo")} : {p: 0, i: 1, d: 2, t: 3};
  const data = v => { if (!v) return null; const m = v.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (m) return `${m[3].length === 2 ? "20" + m[3] : m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`; return /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null; };
  return (temCab ? L.slice(1) : L).map(cel).map(c => ({pessoa: c[ix.p] || "", igreja: ix.i >= 0 ? c[ix.i] || "" : "", data: data(ix.d >= 0 ? c[ix.d] : ""), tipo: ix.t >= 0 ? c[ix.t] || "Visita" : "Visita", obs: "", origem: "importado"})).filter(v => v.pessoa); }
$("#visV")?.addEventListener("change", async e => { if (e.target.id !== "visImp" || !e.target.files[0]) return; const L = lerCsv(await e.target.files[0].text()).slice(0, 500);
  if (!L.length) return toastApp("Não encontrei visitas nesse arquivo"); if (!confirm(`Importar ${L.length} visitas para a sua conta?`)) return;
  let ok = 0; for (const v of L) { try { const r = await client.models.Visita.create(v, {authMode: "userPool"}); if (r.data) { VISITAS.push(r.data); ok++; } } catch (x) { console.error(x); } }
  VISITAS.sort((a, z) => (z.data || "").localeCompare(a.data || "")); visRender(); toastApp(`${ok} visitas importadas`); });
$("#valBtn")?.addEventListener("click", () => { if (!ACEITE) valCarregar(); });
$("#visBtn")?.addEventListener("click", () => { if (ACEITE) visCarregar(); else valCarregar(); });
window.addEventListener("painel", () => { if ($("#valV") && !DEV && !RCA && !EQUIPE) valCarregar(); });

/* ===== Engenharia de blocos (padrão único para App, Dev e RCA) =====
   Todo bloco acoplado nasce desta função: ícone marinho, título em caixa alta, selo opcional e seta.
   Toque abre/fecha o conteúdo ali mesmo. Para criar um bloco novo em qualquer ambiente:
   <template data-bloco="id" data-ic="nomeDoIcone" data-t="Título" data-extra="idDoSelo">conteúdo</template> */
const ICONES = {chave: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8.5-8.5M16 7l2.5 2.5M14 9l2 2"/>', autorizar: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M12 9v6M9 12h6"/>', pessoas: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19.5c.5-3 2.8-5 5.5-5s5 2 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.3c2.6-.4 4.6 1.4 5 4.2"/>',
  termo: '<path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M15 3.5V7h3.5"/><path d="M9 11.5h6M9 15h6M9 18h3.5"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  aceite: '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.4-4.6"/>', auditoria: '<path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="2"/>'};
const SETA = '<svg class="ic agc" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>';
function blocoHTML({id, ic, t, extra, corpo}) {
  return `<section class="card fer" id="${id}Sec"><button type="button" class="agcard" data-acc aria-expanded="false" aria-controls="${id}G"><span class="agi"><svg class="ic" viewBox="0 0 24 24">${ICONES[ic] || ""}</svg></span><span class="agt"><b>${esc(t)}</b></span>${extra ? `<span class="vst" id="${extra}"></span>` : ""}${SETA}</button><div class="feg dg" id="${id}G" hidden>${corpo}</div></section>`; }
function montaBlocos(box) { if (!box) return; box.querySelectorAll("template[data-bloco]").forEach(tp => {
  tp.insertAdjacentHTML("beforebegin", blocoHTML({id: tp.dataset.bloco, ic: tp.dataset.ic, t: tp.dataset.t, extra: tp.dataset.extra, corpo: tp.innerHTML})); tp.remove(); }); }
document.querySelectorAll(".blocos").forEach(montaBlocos);
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest(".agcard[data-acc]"); if (!b) return;
  const on = b.getAttribute("aria-expanded") !== "true", g = document.getElementById(b.getAttribute("aria-controls")); b.setAttribute("aria-expanded", on); if (g) { g.hidden = !on; if (on) mostrar(g); } });

/* ===== RCA · Regularização e Controle de Acessos (vê QUEM acessa, nunca os dados) ===== */
let RC_EU = "", RC_AUT = [], RC_ACE = new Set(), RC_CONTA = {}, RC_ABERTO = "", RC_RESET = {}, RC_CT = [];
/* Cruzamento com a agenda de contatos: pastor distrital pelo distrito; departamental pelo nome. */
const semAc = v => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^(pr\.?|pra\.?|pastor[a]?)\s+/i, "").trim().toLowerCase();
function ctChave(nome, funcao, area) { const ar = semAc(String(area || "").replace(/^distrito de\s+/i, ""));
  const d = funcao === "Pastor distrital" && ar && DISTRITOS.find(x => semAc(x[0]) === ar); if (d) return "dist:" + d[0];
  const n = semAc(nome), dp = n && DEPTAIS.find(x => semAc(x[0]) === n); if (dp) return "dep:" + dp[0];
  const c = n && RC_CT.find(x => semAc(x.nome) === n); return c ? c.chave : ""; }
const ctDe = a => { const k = ctChave(a.nome, a.funcao, a.area); return k ? RC_CT.find(x => x.chave === k) || {chave: k} : null; };
const ctGuardar = (a, whatsapp) => { const c = ctDe(a); if (!c || !whatsapp) return; c.whatsapp = whatsapp; if (!RC_CT.includes(c)) RC_CT.push(c);
  ctGravar(c.chave, {nome: a.nome || c.nome || "", funcao: a.funcao || c.funcao || "", whatsapp, email: a.email || ""}); };
/* Blocos do painel que o RCA pode liberar. Meu Alvo, Meu Planejamento e Acordo de desempenho são do Pr. Eduardo (dados particulares) e não entram aqui. */
const BLOCOS_EQ = [["agenda", "Agenda ANP 2027", "pAgBtn"], ["ferramentas", "Tudo em um só lugar", "ferSec"], ["igrejas", "Minhas Igrejas", "migSec"], ["ianp", "Igrejas ANP", "igaSec"], ["adm", "Administração", "admSec"], ["dep", "Departamentos", "depSec"], ["atd", "Atendimentos da Associação", "atdSec"]];
const TODOS_EQ = BLOCOS_EQ.map(b => b[0]);
const PRESET_EQ = {"Pastor distrital": TODOS_EQ, "Departamental": ["agenda", "ferramentas", "ianp", "adm", "dep", "atd"], "Administração": TODOS_EQ, "Secretaria": TODOS_EQ, "Outro": ["agenda", "ferramentas"]};
const blocosDe = a => Array.isArray(a.blocos) && a.blocos.length ? a.blocos.filter(Boolean) : (PRESET_EQ[a.funcao] || TODOS_EQ);
const chipsEq = (sel, attr) => BLOCOS_EQ.map(([k, l]) => `<button type="button" class="rck" ${attr}="${k}" aria-pressed="${sel.includes(k)}"><i></i>${esc(l)}</button>`).join("");
const LINK_EQUIPE = () => location.origin + "/#equipe";
const primeiro = a => (a.nome || "").replace(/^(pr\.?|pra\.?|pastor[a]?)\s+/i, "").split(" ")[0] || "tudo bem";
const msgLogin = a => `Olá, ${primeiro(a)}! Seu acesso ao app *Planejamento 2027* foi liberado.

1. Abra: ${LINK_EQUIPE()}
2. Toque em *Primeiro acesso: criar minha conta*
3. Use este e-mail: *${a.email}*
4. Crie sua senha (mínimo de 8 caracteres, com pelo menos um número)
5. Digite o código que chegar no seu e-mail

Se o app disser que o e-mail já tem conta, toque em *Entrar* e use a senha que você já tem.${a.validade ? `

Acesso válido até ${a.validade.split("-").reverse().join("/")}.` : ""}`;
const msgReset = (a, senha) => `Olá, ${primeiro(a)}! Fiz o reset da sua senha no app *Planejamento 2027*.

1. Abra: ${LINK_EQUIPE()}
2. Entre com o e-mail *${a.email}* e a senha provisória: *${senha}*
3. O app vai pedir para você criar a sua senha nova.

Seus dados e anotações continuam todos lá.`;
const zap = (tel, txt) => { const t = String(tel || "").replace(/\D/g, ""); if (t.length < 10) return false; window.open("https://wa.me/" + (t.length <= 11 ? "55" + t : t) + "?text=" + encodeURIComponent(txt), "_blank"); return true; };
async function audita(acao, alvo, detalhe) { try { await client.models.Auditoria.create({acao, alvo, detalhe: detalhe || "", feitoPor: RC_EU, em: new Date().toISOString()}, {authMode: "userPool"}); } catch (e) { console.error(e); } }
const statusAut = a => a.status === "revogado" ? ["Revogado", "rev"] : a.validade && a.validade < new Date().toISOString().slice(0, 10) ? ["Vencido", "ven"] : ["Ativo", ""];
const contaTxt = em => { const c = RC_CONTA[em]; return !c ? "" : !c.existe ? ["Sem conta", "ven"] : c.status === "UNCONFIRMED" ? ["Falta confirmar o e-mail", "ven"] : c.status === "FORCE_CHANGE_PASSWORD" ? ["Senha provisória", "ven"] : ["Conta criada", ""]; };
function rcRender() { const box = $("#rcL"); if (!box) return; const A = RC_AUT;
  $("#rcQ").textContent = `${A.filter(a => !statusAut(a)[1]).length} ativos`;
  box.innerHTML = A.map(a => { const [st, c] = statusAut(a), ct = contaTxt(a.email), ab = RC_ABERTO === a.email, B = blocosDe(a), rs = RC_RESET[a.email];
    return `<div class="ri pe${ab ? " on" : ""}"><button type="button" class="pet" data-rcab="${esc(a.email)}" aria-expanded="${ab}"><b>${esc(a.nome || a.email)}</b><span class="st ${c}">${st}</span>
      <small>${esc(a.email)} · ${esc(a.funcao || "")}${a.area ? " · " + esc(a.area) : ""}</small>${ct ? `<small class="ct ${ct[1]}">${ct[0]}${RC_ACE.has(a.email) ? " · termo aceito" : ""}</small>` : ""}</button>
      ${ab ? `<div class="ped">
        <p class="pel">Blocos que ${esc(primeiro(a))} pode ver</p><div class="rcbl">${chipsEq(B, "data-rcbk")}</div>
        <div class="rc2"><div><label class="f">WhatsApp</label><input class="t" type="tel" inputmode="tel" data-rcw value="${esc(a.whatsapp || (ctDe(a) || {}).whatsapp || "")}" placeholder="(44) 99999-9999">${!a.whatsapp && (ctDe(a) || {}).whatsapp ? `<small class="ctx">Trazido de Igrejas ANP</small>` : ""}</div>
          <div><label class="f">Válido até</label><input class="t" type="date" data-rcv value="${esc(a.validade || "")}"></div></div>
        <button type="button" class="send" data-rcsv="${esc(a.email)}">Salvar permissões</button>
        <div class="pea"><button type="button" class="send wa" data-rcwa="${esc(a.email)}">Enviar link pelo WhatsApp</button><button type="button" class="ghost" data-rccp="${esc(a.email)}">Copiar mensagem</button></div>
        <div class="pea"><button type="button" class="ghost" data-rcrs="${esc(a.email)}">Reset de senha</button><button type="button" class="ghost${a.status === "revogado" ? "" : " del"}" data-rc="${esc(a.email)}" data-st="${a.status === "revogado" ? "ativo" : "revogado"}">${a.status === "revogado" ? "Reativar acesso" : "Revogar acesso"}</button></div>
        ${rs ? `<div class="prs"><b>Senha provisória: <code>${esc(rs)}</code></b><small>Mande para ${esc(primeiro(a))}. No próximo login o app pede para criar a senha nova; tudo o que é dele continua lá.</small><button type="button" class="send wa" data-rcrz="${esc(a.email)}">Enviar senha pelo WhatsApp</button></div>` : ""}
      </div>` : ""}</div>`; }).join("") || `<p class="hint">Ninguém cadastrado ainda. Use o bloco <b>Cadastro</b>.</p>`; }
async function rcContas() { try { if (!client.queries || !client.queries.gestaoAcesso || !RC_AUT.length) return;
    const r = await client.queries.gestaoAcesso({acao: "status", emails: JSON.stringify(RC_AUT.map(a => a.email))}, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message);
    RC_CONTA = js(r.data) || {}; rcRender(); } catch (e) { console.error(e); } }
async function rcaCarregar() { try { RC_EU = (await fetchUserAttributes()).email || ""; } catch (e) {}
  if (!client.models.Autorizacao) { $("#rcS").textContent = "O RCA ainda está sendo instalado na AWS. Recarregue em alguns minutos."; return; }
  const [au, ac, ad] = await Promise.all([client.models.Autorizacao.list({authMode: "userPool", limit: 1000}), client.models.Aceite.list({authMode: "userPool", limit: 1000}), client.models.Auditoria.list({authMode: "userPool", limit: 1000})].map(p => p.catch(e => (console.error(e), {data: []}))));
  RC_CT = await ctListar();
  RC_AUT = (au.data || []).sort((a, z) => (a.nome || a.email).localeCompare(z.nome || z.email)); RC_ACE = new Set((ac.data || []).map(x => (x.email || "").toLowerCase()));
  rcRender(); rcContas();
  $("#acQ").textContent = (ac.data || []).length ? String((ac.data || []).length) : "";
  $("#acL").innerHTML = (ac.data || []).sort((a, z) => (z.aceitoEm || "").localeCompare(a.aceitoEm || "")).map(x => `<div class="ri"><b>${esc(x.email || "—")}</b><span class="st">v${esc(x.versao)}</span><small>${dtBR(x.aceitoEm)}</small></div>`).join("") || `<p class="hint">Nenhum aceite registrado.</p>`;
  $("#auL").innerHTML = (ad.data || []).sort((a, z) => (z.em || "").localeCompare(a.em || "")).slice(0, 80).map(x => `<div class="ri"><b>${esc(x.acao)} · ${esc(x.alvo || "")}</b><small>${dtBR(x.em)} · por ${esc(x.feitoPor || "—")}${x.detalhe ? " · " + esc(x.detalhe) : ""}</small></div>`).join("") || `<p class="hint">Sem registros.</p>`;
  const t = await cfgLer("termo"); TERMO = t && t.v ? t : TERMO0; $("#tmV").value = TERMO.v; $("#tmT").value = TERMO.t;
  const sb = await cfgLer("sistemas"); SISTEMAS = Array.isArray(sb) ? sb : [{nome: "ACMS", url: ""}, {nome: "7Me", url: ""}, {nome: "Minha ES", url: ""}]; sbRender(); }
function sbRender() { $("#sbL").innerHTML = SISTEMAS.map((x, i) => `<div class="sb"><input data-sbn="${i}" value="${esc(x.nome || "")}" placeholder="Nome"><input data-sbu="${i}" type="url" value="${esc(x.url || "")}" placeholder="https://endereço oficial"><button type="button" data-sbx="${i}" aria-label="Remover">×</button></div>`).join(""); }
async function cfgGravar(chave, dados) { const ent = {chave, dados: JSON.stringify(dados), atualizadoEm: new Date().toISOString()}; let r = await client.models.Config.update(ent, {authMode: "userPool"}); if (!r.data) r = await client.models.Config.create(ent, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message); }
async function autGravar(ent) { let r = await client.models.Autorizacao.update(ent, {authMode: "userPool"}); if (!r.data) r = await client.models.Autorizacao.create(ent, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message); return r.data; }
/* Cadastro: os blocos já vêm marcados conforme a função; dá para ajustar antes de salvar */
const rcFormBlocos = () => [...document.querySelectorAll("#rcB [data-rcfk][aria-pressed=true]")].map(b => b.dataset.rcfk);
const rcPreset = () => { const b = $("#rcB"); if (b) b.innerHTML = chipsEq(PRESET_EQ[$("#rcFn").value] || TODOS_EQ, "data-rcfk"); };
rcPreset(); $("#rcFn")?.addEventListener("change", rcPreset);
{ const dl = document.createElement("datalist"); dl.id = "rcDist"; dl.innerHTML = DISTRITOS.map(d => `<option value="${esc(d[0])}">`).join(""); document.body.append(dl); $("#rcA")?.setAttribute("list", "rcDist"); }
function rcCruzar() { if ($("#rcW").value.trim()) return; const c = ctDe({nome: $("#rcN").value, funcao: $("#rcFn").value, area: $("#rcA").value}); if (!c || !c.whatsapp) return;
  $("#rcW").value = c.whatsapp; if (!$("#rcN").value.trim() && c.nome) $("#rcN").value = c.nome; $("#rcS").textContent = "WhatsApp trazido de Igrejas ANP" + (c.nome ? " (" + c.nome + ")" : "") + "."; }
["rcN", "rcA", "rcFn"].forEach(id => $("#" + id)?.addEventListener("change", rcCruzar));
$("#rcB")?.addEventListener("click", e => { const b = e.target.closest("[data-rcfk]"); if (b) b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); });
$("#rcF").addEventListener("submit", async e => { e.preventDefault(); const em = $("#rcE").value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(em)) return $("#rcS").textContent = "E-mail inválido.";
  const ent = {email: em, nome: $("#rcN").value.trim(), funcao: $("#rcFn").value, area: $("#rcA").value.trim(), validade: $("#rcV").value || null, whatsapp: $("#rcW").value.trim(), blocos: rcFormBlocos(), status: "ativo", autorizadoPor: RC_EU, atualizadoEm: new Date().toISOString()};
  if (!ent.blocos.length) return $("#rcS").textContent = "Marque pelo menos um bloco.";
  try { await autGravar(ent); ctGuardar(ent, ent.whatsapp); await audita("Cadastrou", em, `${ent.funcao}${ent.area ? " · " + ent.area : ""} · blocos: ${ent.blocos.join(", ")}`); e.target.reset(); rcPreset(); RC_ABERTO = em; $("#rcS").textContent = "Cadastrado ✓ Abra a pessoa em Pessoas para mandar o link."; rcaCarregar(); }
  catch (x) { console.error(x); $("#rcS").textContent = "Não foi possível salvar agora."; } });
/* Pessoas: tocar abre as permissões; dali sai o link, o reset de senha e o revogar */
$("#rcL").addEventListener("click", async e => { const t = e.target.closest("button"); if (!t) return; const em = t.dataset.rcab || t.dataset.rcsv || t.dataset.rcwa || t.dataset.rccp || t.dataset.rcrs || t.dataset.rcrz || t.dataset.rc, a = RC_AUT.find(x => x.email === em);
  if (t.dataset.rcbk) { t.setAttribute("aria-pressed", t.getAttribute("aria-pressed") !== "true"); return; }
  if (!a) return; const box = t.closest(".pe");
  if (t.dataset.rcab) { RC_ABERTO = RC_ABERTO === em ? "" : em; rcRender(); return; }
  const campos = () => ({blocos: [...box.querySelectorAll("[data-rcbk][aria-pressed=true]")].map(b => b.dataset.rcbk), whatsapp: box.querySelector("[data-rcw]").value.trim(), validade: box.querySelector("[data-rcv]").value || null});
  try {
    if (t.dataset.rcsv) { const c = campos(); if (!c.blocos.length) return toastApp("Marque pelo menos um bloco");
      Object.assign(a, await autGravar({email: em, ...c, atualizadoEm: new Date().toISOString()}) || c); ctGuardar(a, c.whatsapp); await audita("Permissões", em, "blocos: " + c.blocos.join(", ") + (c.validade ? " · até " + c.validade : "")); toastApp("Permissões salvas"); rcRender(); }
    else if (t.dataset.rcwa) { const c = campos(); if (!zap(c.whatsapp, msgLogin({...a, ...c}))) { toastApp("Digite o WhatsApp com DDD"); box.querySelector("[data-rcw]").focus(); return; }
      if (c.whatsapp !== (a.whatsapp || "")) { await autGravar({email: em, whatsapp: c.whatsapp, atualizadoEm: new Date().toISOString()}); a.whatsapp = c.whatsapp; ctGuardar(a, c.whatsapp); } await audita("Gerou login", em, "link enviado pelo WhatsApp"); }
    else if (t.dataset.rccp) { await navigator.clipboard.writeText(msgLogin(a)).then(() => toastApp("Mensagem copiada"), () => toastApp("Não foi possível copiar")); await audita("Gerou login", em, "mensagem copiada"); }
    else if (t.dataset.rcrs) { if (!confirm(`Fazer o reset da senha de ${a.nome || em}? Ele recebe uma senha provisória e cria a dele no próximo login. Os dados dele não mudam.`)) return;
      t.disabled = true; t.textContent = "Gerando…";
      const r = await client.queries.gestaoAcesso({acao: "reset", email: em}, {authMode: "userPool"}); if (r.errors && r.errors.length) throw new Error(r.errors[0].message); const d = js(r.data) || {};
      if (!d.ok) { toastApp(d.motivo === "semConta" ? "Essa pessoa ainda não criou a conta: mande o link de primeiro acesso" : "Não foi possível fazer o reset"); rcRender(); return; }
      RC_RESET[em] = d.senha; await audita("Reset de senha", em, "senha provisória gerada"); rcRender(); rcContas(); }
    else if (t.dataset.rcrz) { if (!zap(box.querySelector("[data-rcw]").value, msgReset(a, RC_RESET[em]))) toastApp("Digite o WhatsApp com DDD"); }
    else if (t.dataset.rc) { if (t.dataset.st === "revogado" && !confirm("Revogar o acesso de " + (a.nome || em) + "?")) return;
      await autGravar({email: em, status: t.dataset.st, atualizadoEm: new Date().toISOString()}); a.status = t.dataset.st; await audita(t.dataset.st === "revogado" ? "Revogou" : "Reativou", em); rcRender(); }
  } catch (x) { console.error(x); toastApp("Não foi possível agora: " + (x.message || "tente de novo")); rcRender(); } });
$("#tmGo").addEventListener("click", async () => { const v = $("#tmV").value.trim(), t = $("#tmT").value.trim(); if (!v || !t) return;
  if (v === TERMO.v && t !== TERMO.t && !confirm("O texto mudou mas a versão é a mesma. Quem já aceitou NÃO precisará aceitar de novo. Continuar?")) return;
  try { await cfgGravar("termo", {v, t}); await audita("Termo", "versão " + v, v !== TERMO.v ? "nova versão: todos aceitam de novo" : "texto ajustado"); TERMO = {v, t}; toastApp("Termo salvo"); rcaCarregar(); } catch (x) { console.error(x); toastApp("Não foi possível salvar"); } });
$("#sbL").addEventListener("input", e => { const t = e.target; if (t.dataset.sbn !== undefined) SISTEMAS[+t.dataset.sbn].nome = t.value; if (t.dataset.sbu !== undefined) SISTEMAS[+t.dataset.sbu].url = t.value.trim(); });
$("#sbL").addEventListener("click", e => { const b = e.target.closest("[data-sbx]"); if (b) { SISTEMAS.splice(+b.dataset.sbx, 1); sbRender(); } });
$("#sbAdd").addEventListener("click", () => { SISTEMAS.push({nome: "", url: ""}); sbRender(); });
$("#sbGo").addEventListener("click", async () => { const L = SISTEMAS.filter(x => x.nome && /^https:\/\//.test(x.url)); if (L.length !== SISTEMAS.filter(x => x.nome || x.url).length) return toastApp("Use endereços que começam com https://");
  try { await cfgGravar("sistemas", L); await audita("Sistemas oficiais", L.map(x => x.nome).join(", ")); toastApp("Sistemas salvos"); } catch (x) { console.error(x); toastApp("Não foi possível salvar"); } });
$("#rcOut").addEventListener("click", async () => { await signOut().catch(() => {}); trava(); });

/* Topo do celular (barra de status) acompanha a tela: escuro na abertura, no login e na entrada; claro no painel */
(() => { const tc = document.querySelector('meta[name="theme-color"]'); if (!tc) return;
  const cor = () => { const ab = document.getElementById("abertura"), escuro = (ab && !ab.classList.contains("sai")) || document.getElementById("entrada") || !$("#vLock").hidden; const c = escuro ? "#1c0638" : "#ffffff"; if (tc.content !== c) tc.content = c; document.documentElement.style.background = escuro ? "#0a0420" : ""; document.documentElement.classList.toggle("escuro", !!escuro); };
  new MutationObserver(cor).observe(document.body, {childList: true}); new MutationObserver(cor).observe($("#vLock"), {attributes: true, attributeFilter: ["hidden"]}); window.addEventListener("abertura-fim", () => setTimeout(cor, 0)); cor(); })();

/* etapa inicial quando não há abertura (ex.: atualização automática) */
setTimeout(() => Palco.decidir(), 0);

/* Diagnóstico da tela infinita (só no Dev): mostra se o iPhone liberou o conteúdo por trás da hora/câmera */
if (DEV) setTimeout(() => { const inst = navigator.standalone === true || matchMedia("(display-mode: standalone)").matches;
  const m = document.createElement("div"); m.style.cssText = "position:fixed;left:0;top:0;height:env(safe-area-inset-top);width:1px;visibility:hidden"; document.body.append(m);
  const topo = m.getBoundingClientRect().height; m.remove();
  const ok = inst && topo > 0; toastApp(!inst ? "Diagnóstico: aberto no Safari (tela infinita só no ícone)" : ok ? "Diagnóstico: tela infinita ATIVA ✓" : "Diagnóstico: tela infinita INATIVA · apague e adicione o ícone de novo"); }, 5200);

/* ===== Motor de cruzamento (regras 1, 2 e 7) — dados lidos pelo agente dos sistemas oficiais, só na conta do dono ===== */
let CRUZ = [], RODADAS = [], cruzCarregado = false, COFRE = {conectado: false};
const hojeISO = () => new Date().toISOString().slice(0, 10);
const normN = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const REGRAS = {
  /* 1 · Alvo × estudos: estudos bíblicos ativos lidos do ACMS alimentam o Meu Alvo */
  estudos() { return CRUZ.filter(c => c.tipo === "estudo").length; },
  /* 2 · Interessados sem visita há 30 dias (cruza com Minhas visitas) */
  semVisita() { const lim = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
    const visitados = new Set(VISITAS.filter(v => (v.data || "") >= lim).map(v => normN(v.pessoa)));
    return CRUZ.filter(c => c.tipo === "interessado" && !visitados.has(normN(c.nome))); },
  /* 7 · Aniversariantes dos próximos 7 dias */
  aniversariantes() { const h = new Date(); const dias = [...Array(7)].map((_, i) => { const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() + i); return `${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
    return CRUZ.filter(c => c.tipo === "membro" && c.data && dias.includes(c.data.slice(5))).sort((a, z) => dias.indexOf(a.data.slice(5)) - dias.indexOf(z.data.slice(5))); }
};
async function cruzCarregar() { if (cruzCarregado || !ACEITE || !client.models.Cruzamento) return; cruzCarregado = true;
  try { const [c, r] = await Promise.all([client.models.Cruzamento.list({authMode: "userPool", limit: 5000}), client.models.Rodada.list({authMode: "userPool", limit: 200})]);
    CRUZ = c.data || []; RODADAS = (r.data || []).sort((a, z) => (z.em || "").localeCompare(a.em || ""));
    if (client.queries.cofreSistemas) { const q = await client.queries.cofreSistemas({acao: "status"}, {authMode: "userPool"}); COFRE = js(q.data) || COFRE; }
  } catch (e) { console.error(e); cruzCarregado = false; }
  cruzAlvo(); visRender(); }
/* Regra 1 aplicada: o Meu Alvo recebe os estudos do ACMS (o pastor ainda pode corrigir à mão) */
function cruzAlvo() { const n = REGRAS.estudos(); if (!n || typeof alD === "undefined") return; if (alD.estudosFonte !== "manual") { alD.estudos = n; alD.estudosFonte = "acms"; alPreencher(); } }
function cruzHTML() { if (!ACEITE) return "";
  const ult = RODADAS[0], sem = REGRAS.semVisita(), ani = REGRAS.aniversariantes(), est = REGRAS.estudos();
  const cofre = COFRE.conectado
    ? `<div class="cz-ok"><b>Sistemas conectados</b><span>Rodada automática todo dia às 5h${ult ? ` · última: ${dtBR(ult.em)} (${esc(ult.status || "")})` : " · aguardando a primeira rodada"}</span><button type="button" data-cz="desc">Desconectar</button></div>`
    : `<form class="cz-con" id="czF"><p class="sg">Conectar sistemas oficiais</p><p class="hint">O agente entra no ACMS, 7Mount e Minha ES com o seu acesso, todo dia às 5h, lê só o necessário e cruza nos seus blocos. A senha fica no cofre criptografado; ninguém vê.</p>
        <input id="czE" type="email" inputmode="email" placeholder="seunome@adventistas.org" autocomplete="off"><input id="czS" type="password" placeholder="Senha dos sistemas" autocomplete="off"><button type="submit" class="send">Conectar e ativar automação</button><p class="hint" id="czM"></p></form>`;
  return `<div class="cz">${cofre}
    <div class="cz-g"><div class="cz-c"><small>Estudos (ACMS)</small><b>${est || "—"}</b><span>alimenta o Meu Alvo</span></div><div class="cz-c ${sem.length ? "al" : ""}"><small>Sem visita 30 dias</small><b>${CRUZ.length ? sem.length : "—"}</b><span>interessados</span></div><div class="cz-c"><small>Aniversários</small><b>${CRUZ.length ? ani.length : "—"}</b><span>próximos 7 dias</span></div></div>
    ${sem.length ? `<p class="sg">Precisam de visita</p>${sem.slice(0, 20).map(c => `<div class="vi"><time>!</time><div><b>${esc(c.nome)}</b><small>${esc(c.igreja || "")} · interessado</small></div><button type="button" data-czv="${esc(c.nome)}|${esc(c.igreja || "")}" aria-label="Registrar visita">＋</button></div>`).join("")}` : ""}
    ${ani.length ? `<p class="sg">Aniversariantes</p>${ani.slice(0, 20).map(c => `<div class="vi"><time><span>${+c.data.slice(8)}</span>${MESES_C[+c.data.slice(5, 7) - 1]}</time><div><b>${esc(c.nome)}</b><small>${esc(c.igreja || "")}</small></div><span></span></div>`).join("")}` : ""}</div>`; }
$("#visV")?.addEventListener("submit", async e => { if (e.target.id !== "czF") return; e.preventDefault(); const m = $("#czM"), em = $("#czE").value.trim(), sn = $("#czS").value;
  if (!/@adventistas\.org$/i.test(em)) return m.textContent = "Use o e-mail @adventistas.org."; if (!sn) return m.textContent = "Digite a senha.";
  m.textContent = "Guardando no cofre…";
  try { if (!client.queries.cofreSistemas) throw new Error("ainda instalando na AWS"); const r = await client.queries.cofreSistemas({acao: "salvar", email: em, senha: sn, hora: "05:00"}, {authMode: "userPool"});
    if (r.errors && r.errors.length) throw new Error(r.errors[0].message); COFRE = js(r.data) || {conectado: true}; $("#czS").value = ""; visRender(); toastApp("Automação ativada · primeira rodada às 5h"); }
  catch (x) { console.error(x); m.textContent = "Não foi possível: " + (x.message || "tente de novo"); } }, true);
$("#visV")?.addEventListener("click", async e => { const t = e.target.closest("[data-cz],[data-czv]"); if (!t) return; e.stopPropagation();
  if (t.dataset.cz === "desc") { if (!confirm("Desconectar os sistemas? A senha é apagada do cofre e a automação desliga.")) return;
    try { await client.queries.cofreSistemas({acao: "apagar"}, {authMode: "userPool"}); COFRE = {conectado: false}; visRender(); toastApp("Sistemas desconectados"); } catch (x) { console.error(x); } }
  else if (t.dataset.czv) { const [n, ig] = t.dataset.czv.split("|"); $("#vfP").value = n; if (ig) $("#vfI").value = ig; $("#vfP").scrollIntoView({behavior: "smooth", block: "center"}); } }, true);
$("#visBtn")?.addEventListener("click", () => cruzCarregar());

/* ===== Apps dentro dos blocos (Tudo em um só lugar, Meu Planejamento): trocar ícone, cor e ordem ===== */
function chaveApp(fe) { return fe.dataset.plano || fe.getAttribute("href") || (fe.querySelector(".fn") || {}).textContent || ""; }
function appsAplicar(L) { const A = L.apps || {};
  document.querySelectorAll("#pBlocos .fe").forEach(fe => { const k = chaveApp(fe), fi = fe.querySelector(".fi"); if (!fi) return;
    if (fi.dataset.oic === undefined) fi.dataset.oic = fi.innerHTML; const ic = (A.ic || {})[k], cor = (A.cor || {})[k];
    fi.innerHTML = ic ? `<svg class="ic" viewBox="0 0 24 24">${limpaSvg(ic)}</svg>` : fi.dataset.oic; fi.classList.toggle("cx", !!cor); fi.style.setProperty("--cx", cor || ""); });
  Object.entries(A.ordem || {}).forEach(([gid, ord]) => { const g = document.getElementById(gid); if (!g) return; const fes = [...g.querySelectorAll(":scope .fe")]; if (!fes.length) return;
    const pai = fes[0].parentElement; fes.filter(f => f.parentElement === pai).sort((a, z) => { const ia = ord.indexOf(chaveApp(a)), iz = ord.indexOf(chaveApp(z)); return (ia < 0 ? 999 : ia) - (iz < 0 ? 999 : iz); }).forEach(f => pai.append(f)); }); }
function shIconeApp(fe) { const k = chaveApp(fe), A = LYR.apps = LYR.apps || {}; A.ic = A.ic || {}; A.cor = A.cor || {}; const nome = (fe.querySelector(".fn") || {}).textContent || "App";
  sh(`<h3>Ícone · ${esc(nome)}</h3><div class="icp"><span class="agi${A.cor[k] ? " cx" : ""}" style="--cx:${A.cor[k] || ""}">${fe.querySelector(".fi").innerHTML}</span>
      <form class="icg" id="icFa"><input type="text" id="icTa" placeholder="Descreva o ícone" autocomplete="off"><button type="submit">✦ Gerar</button></form></div><p class="hint" id="icSa"></p>
    <label class="l">Biblioteca</label><div class="icb">${Object.keys(ICN).map(n => `<button type="button" data-ial="${n}">${svgI(n)}</button>`).join("")}</div>
    <label class="l">Cor do fundo</label>${swatches(A.cor[k], "ac")}<div class="elk">${A.ic[k] || A.cor[k] ? `<button type="button" data-iaor>Voltar ao original</button>` : ""}</div>`);
  $("#estSh").dataset.app = k; $("#estSh").dataset.id = ""; }
$("#estSh").addEventListener("click", e => { const t = e.target.closest("[data-ial],[data-iaor],[data-ac]"); const k = $("#estSh").dataset.app; if (!t || !k) return; const A = LYR.apps;
  if (t.dataset.ial) A.ic[k] = ICN[t.dataset.ial]; else if (t.dataset.ac) A.cor[k] = t.dataset.ac; else { delete A.ic[k]; delete A.cor[k]; }
  salvaRascunho(); const fe = [...document.querySelectorAll("#pBlocos .fe")].find(f => chaveApp(f) === k); if (fe) shIconeApp(fe); });
$("#estSh").addEventListener("input", e => { if (e.target.dataset.acc === undefined) return; const k = $("#estSh").dataset.app; if (!k) return; LYR.apps.cor[k] = e.target.value; salvaRascunho(); });
$("#estSh").addEventListener("submit", async e => { if (e.target.id !== "icFa") return; e.preventDefault(); const k = $("#estSh").dataset.app, t = $("#icTa").value.trim(); if (!t || !k) return; $("#icSa").textContent = "Gerando com o Motor SVP…";
  try { if (!client.queries || !client.queries.motorSvp) throw new Error("o Motor SVP ainda não foi ligado na AWS");
    const r = await client.queries.motorSvp({mensagens: JSON.stringify([{papel: "eu", texto: `Crie somente um ícone (sem ações): ${t}`}]), layout: "{}", blocos: "[]"}, {authMode: "userPool"});
    const d = js(r.data) || {}; if (!d.icone || !d.icone.svg) throw new Error("a IA não devolveu ícone"); LYR.apps.ic[k] = limpaSvg(d.icone.svg); salvaRascunho();
    const fe = [...document.querySelectorAll("#pBlocos .fe")].find(f => chaveApp(f) === k); if (fe) shIconeApp(fe); } catch (x) { $("#icSa").textContent = "Não deu: " + x.message; } });
/* segurar um app dentro do bloco selecionado: ele levanta e muda de lugar entre os outros apps */
let aArr = null, aT = 0, aX = 0, aY = 0;
function aInicio(fe, x, y) { aX = x; aY = y; clearTimeout(aT); aT = setTimeout(() => { aT = 0; aArr = fe; fe.classList.add("vivo"); gEngole = true; if (navigator.vibrate) navigator.vibrate(12); }, 380); }
function aMove(x, y, ev) { if (!aArr) { if (aT && Math.abs(x - aX) + Math.abs(y - aY) > 9) { clearTimeout(aT); aT = 0; } return; } if (ev && ev.cancelable) ev.preventDefault();
  const alvo = [...aArr.parentElement.children].find(z => z !== aArr && z.classList.contains("fe") && (() => { const r = z.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; })());
  if (alvo) { const r = alvo.getBoundingClientRect(); alvo[x > r.left + r.width / 2 ? "after" : "before"](aArr); } }
function aFim() { clearTimeout(aT); aT = 0; if (!aArr) return; const pai = aArr.parentElement, g = aArr.closest("[id]"); aArr.classList.remove("vivo"); aArr = null;
  const gid = pai.closest(".feg") ? pai.closest(".feg").id : g.id; LYR.apps = LYR.apps || {}; (LYR.apps.ordem = LYR.apps.ordem || {})[gid] = [...pai.querySelectorAll(":scope > .fe")].map(chaveApp); salvaRascunho(); setTimeout(() => { gEngole = false; }, 350); }
document.addEventListener("touchstart", e => { const fe = e.target.closest && e.target.closest("#pBlocos .fe"); if (EST && fe && gSel && gSel.contains(fe) && e.touches.length === 1) { e.stopPropagation(); aInicio(fe, e.touches[0].clientX, e.touches[0].clientY); } }, {capture: true, passive: true});
document.addEventListener("touchmove", e => { if (aArr || aT) aMove(e.touches[0].clientX, e.touches[0].clientY, e); }, {passive: false});
document.addEventListener("touchend", aFim);
document.addEventListener("mousedown", e => { const fe = e.target.closest && e.target.closest("#pBlocos .fe"); if (EST && fe && gSel && gSel.contains(fe)) { e.stopPropagation(); aInicio(fe, e.clientX, e.clientY); } }, true);
document.addEventListener("mousemove", e => { if (aArr || aT) aMove(e.clientX, e.clientY, e); });
document.addEventListener("mouseup", aFim);

/* ===== Líderes (Administração e Departamentos): foto, função, WhatsApp e itinerário ANP do 1º semestre, cruzado com o distrito ===== */
const normL = t => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toUpperCase();
const lidItin = nome => { const n = normL(nome); return ITIN_ANP.find(x => normL(x[0]) === n || normL(x[0]).split(" ").slice(0, 2).join(" ") === n.split(" ").slice(0, 2).join(" ")) || null; };
const NOSSAS = () => ((DISTRITOS.find(d => d[0] === MEU_DIST) || [, []])[1]).map(g => normL(g[0])).concat([normL(MEU_DIST)]);
const ehNosso = it => { const t = normL(it[1] + " " + it[2]); return NOSSAS().some(n => n.length > 3 && t.includes(n)); };
const WA_SVG = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.7-.3-1.4-.7-2-1.3-.5-.5-.9-1-1.3-1.7-.1-.2 0-.4.1-.5l.4-.5.3-.4v-.4l-.8-1.9c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2c0 1.3.9 2.5 1 2.7.1.2 1.8 2.8 4.4 3.9 1.6.7 2.3.8 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.5-.2z"/></svg>`;
// Contatos públicos das secretarias nos perfis de líderes da ANP.
const WA_ANP = {
  "Walter Teixeira": "5544997125393",
  "Wesley Reis": "5544997300908",
  "Ronei Pereira": "5544997510059",
  "Allysson Santiago": "5544999244000",
  "Antônio Carrafa": "5544997125393",
  "Cláudia Graepp": "5544997510079",
  "Ewert Guzman": "5544997510079",
  "Jederson Zukovski": "5544999329928",
  "Luiz Fernando": "5544999244000",
  "Vanessa Otaviano": "5544998076886",
};
const depsDe = nome => Object.keys(LIDER).filter(k => LIDER[k] === nome);
const telDe = nome => {
  const salvo = LS.get("pe27wa:" + slug(nome));
  if (typeof salvo === "string") return salvo;
  for (const k of depsDe(nome)) {
    const tel = CV(k).tel;
    if (tel) return tel;
  }
  return WA_ANP[nome] || "";
};
const nomeLider = it => Object.values(LIDER).find(n => normL(n) === normL(it[0])) || it[0];
function waBtn(nome, numero = telDe(nome)) { const tel = numero.replace(/\D/g, "");
  return tel ? `<a class="ldc-wa" href="https://wa.me/${tel.length <= 11 ? "55" + tel : tel}?text=${encodeURIComponent(`Olá, ${nome.split(" ")[0]}! Aqui é o Pr. Eduardo Montanha, do Distrito de ${MEU_DIST}.`)}" target="_blank" rel="noopener" aria-label="Abrir WhatsApp para ${esc(nome)}">${WA_SVG}</a>`
    : `<button type="button" class="ldc-wa off" data-ldnome="${esc(nome)}" aria-label="Cadastrar WhatsApp de ${esc(nome)}">${WA_SVG}</button>`; }
function itinHTML(it) { if (!it) return ""; const vis = it[2].filter(ehNosso), hoje = new Date().toISOString().slice(0, 10), prox = it[2].filter(x => x[0] >= hoje && x[1] && !/^(ANP|USB|F[ÉE]RIAS)$/.test(x[1]));
  return `${vis.length ? `<div class="ldv"><b>No seu distrito</b>${vis.map(x => `<span>${x[0].slice(8)}/${x[0].slice(5, 7)} · ${esc(x[2] || x[1])}</span>`).join("")}</div>` : ""}
    <details class="ldi"><summary>Itinerário 1º semestre <small>${prox.length ? "próximo: " + prox[0][0].slice(8) + "/" + prox[0][0].slice(5, 7) + " · " + esc(prox[0][1]) : it[2].length + " sábados"}</small></summary>
      ${[0, 1, 2, 3, 4, 5].map(m => { const L = it[2].filter(x => +x[0].slice(5, 7) === m + 1); return L.length ? `<p class="ldm">${MESES[m]}</p>${L.map(x => `<div class="ldr${ehNosso(x) ? " nosso" : ""}"><time>${x[0].slice(8)}/${x[0].slice(5, 7)}</time><div><b>${esc(x[1] || "—")}</b>${x[2] ? `<small>${esc(x[2])}${x[3] ? " · " + esc(x[3]) : ""}</small>` : ""}</div></div>`).join("")}` : ""; }).join("")}</details>`; }
const funcaoDe = it => it ? String(it[1]).replace(/\s*\/\s*/g, " · ") : "";
const fotoH = (nome, it) => { const f = FOTOS[nome] || (it && FOTOS[it[0]]); return f ? `<img src="${f}" alt="" loading="lazy" decoding="async">` : `<span class="ldc-i">${esc(nome[0])}</span>`; };
function liderCard(id) { let box = $("#pLid"); if (!box) { box = document.createElement("div"); box.id = "pLid"; $("#pDetM").before(box); }
  const nome = LIDER[id], it = nome && lidItin(nome); if (!nome) { box.innerHTML = ""; return; }
  box.innerHTML = `<div class="ldc">${fotoH(nome, it)}<div><b>${esc(nome)}</b><span>${esc(funcaoDe(it))}</span></div>${waBtn(nome)}</div>${itinHTML(it)}`; }
/* Administração e Departamentos: só as pessoas — foto, nome, função e WhatsApp (toque abre o itinerário) */
const WA_LIDERES_CONFIRMADOS = { "Jederson Zukovski": "5544999882801" };
const ADM_NOMES = ["Walter Teixeira", "Wesley Reis", "Ronei Pereira"];
/* Ícone de WhatsApp em todos: vazio até você cadastrar (toque no ícone); com número, abre a conversa.
   Os números ficam também na AWS (agenda Contato): trocar de celular não perde nada, e o RCA cruza pelo nome. */
const waChave = nome => { const n = semAc(nome), d = DEPTAIS.find(x => semAc(x[0]) === n); return d ? "dep:" + d[0] : "ld:" + nome; };
const waFuncao = nome => { const it = ITIN_ANP.find(x => normL(x[0]) === normL(nome)); return it ? funcaoDe(it) : ""; };
async function waCarregar() { if (!OWN || !client.models || !client.models.Contato) return; const CTS = await ctListar(); let mudou = false;
  ITIN_ANP.forEach(it => { const nome = nomeLider(it), k = waChave(nome), c = CTS.find(x => x.chave === k), loc = LS.get("pe27wa:" + slug(nome));
    if (typeof loc !== "string" && c && c.whatsapp) { LS.set("pe27wa:" + slug(nome), c.whatsapp); mudou = true; } // AWS → este celular
    else if (typeof loc === "string" && loc && (!c || c.whatsapp !== loc)) ctGravar(k, {nome, funcao: waFuncao(nome) || undefined, whatsapp: loc}); }); // este celular → AWS
  if (mudou) { pessoas(); if (pSel) liderCard(pSel); } }
const waPessoa = nome => { const v = LS.get("pe27wa:" + slug(nome)); return typeof v === "string" ? v : WA_LIDERES_CONFIRMADOS[nome] || ""; };
function pessoas() { const abertos = new Set([...document.querySelectorAll(".ldp[open]")].map(x => x.dataset.nome));
  const row = it => { const nome = nomeLider(it); return `<details class="ldp" data-nome="${esc(nome)}"${abertos.has(nome) ? " open" : ""}><summary>${fotoH(nome, it)}<div><b>${esc(nome)}</b><span>${esc(funcaoDe(it))}</span></div>${waBtn(nome, waPessoa(nome))}</summary><div class="ldb">${waPessoa(nome) ? `<button type="button" class="ldtw" data-ldnome="${esc(nome)}">Trocar WhatsApp</button>` : ""}${itinHTML(it)}</div></details>`; };
  const ehAdm = it => ADM_NOMES.some(n => normL(n) === normL(it[0]));
  $("#admL").innerHTML = ITIN_ANP.filter(ehAdm).map(row).join("");
  $("#depL").innerHTML = ITIN_ANP.filter(it => !ehAdm(it)).map(row).join(""); atendimentos(); }
/* Atendimentos da Associação: cruza a agenda de toda a Administração e dos departamentais com as igrejas do distrito
   de quem está no painel (MEU_DIST). Automático: cada pastor que entrar vê os atendimentos do próprio distrito. */
function igrejaDe(x) { const t = normL(x[1] + " " + x[2]), L = (DISTRITOS.find(d => d[0] === MEU_DIST) || [, []])[1];
  const g = L.find(g => normL(g[0]).length > 3 && t.includes(normL(g[0]))); return g ? g[0] : MEU_DIST; }
function atendimentos() { const box = $("#atdL"); if (!box) return; const hoje = new Date().toISOString().slice(0, 10), abertos = new Set([...box.querySelectorAll(".ldp[open]")].map(x => x.dataset.k));
  const V = []; ITIN_ANP.forEach(it => it[2].forEach(x => { if (x[1] && !/^(ANP|USB|F[ÉE]RIAS)$/.test(x[1]) && ehNosso(x)) V.push({it, x, nome: nomeLider(it)}); }));
  V.sort((a, z) => a.x[0].localeCompare(z.x[0]) || a.nome.localeCompare(z.nome));
  const dia = d => `Sábado ${d.slice(8)} de ${MESES[+d.slice(5, 7) - 1]}`, tri = d => `${Math.ceil(+d.slice(5, 7) / 3)}º trimestre de ${d.slice(0, 4)}`;
  // período coberto pelo itinerário oficial (semestres com datas carregadas)
  const sem = [...new Set(ITIN_ANP.flatMap(it => it[2].map(x => `${+x[0].slice(5, 7) <= 6 ? 1 : 2}º semestre de ${x[0].slice(0, 4)}`)))].sort((a, z) => a.slice(-4).localeCompare(z.slice(-4)) || a.localeCompare(z));
  const row = v => { const k = v.nome + v.x[0], ev = String(v.x[2] || "").split(" — ").slice(1).join(" — ") || v.x[2] || "";
    return `<details class="ldp" data-k="${esc(k)}"${abertos.has(k) ? " open" : ""}><summary>${fotoH(v.nome, v.it)}<div><b>${esc(v.nome)}</b><span>${esc(funcaoDe(v.it))}</span><span class="atq">${esc(igrejaDe(v.x))}</span></div>${waBtn(v.nome, waPessoa(v.nome))}</summary>
      <div class="ldb"><div class="ldv"><b>${dia(v.x[0]).replace("Sábado ", "")} · ${Math.ceil(+v.x[0].slice(5, 7) / 3)}º tri</b><span>${esc(ev || "Visita ao distrito")}${v.x[3] ? " · " + esc(v.x[3]) : ""}</span></div></div></details>`; };
  const grupo = L => { let h = "", d0 = "", t0 = ""; L.forEach(v => { const t = tri(v.x[0]);
      if (t !== t0) { t0 = t; const n = L.filter(z => tri(z.x[0]) === t).length; h += `<p class="atdt">${t}<small>${n} atendimento${n > 1 ? "s" : ""}</small></p>`; d0 = ""; }
      if (v.x[0] !== d0) { d0 = v.x[0]; h += `<p class="atdd">${dia(d0)}</p>`; } h += row(v); }); return h; };
  const prox = V.filter(v => v.x[0] >= hoje), ja = V.filter(v => v.x[0] < hoje);
  box.innerHTML = `<p class="atdi">Segue abaixo o departamental que irá atender seu distrito neste trimestre!</p><p class="atdo">Itinerário oficial ANP · ${sem.join(" e ")}<small>Distrito de ${esc(MEU_DIST)}</small></p>` + (prox.length ? grupo(prox) : `<p class="hint">Nenhum atendimento da Associação marcado para o Distrito de ${esc(MEU_DIST)} nos próximos sábados.</p>`)
    + (ja.length ? `<details class="atdp"><summary>Já realizados · ${ja.length}</summary>${grupo(ja.reverse())}</details>` : ""); }
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-ldnome]"); if (!b) return; e.preventDefault(); const nome = b.dataset.ldnome, v = prompt(`WhatsApp de ${nome} (com DDD):`, b.closest(".ldp") ? waPessoa(nome) : telDe(nome)); if (v === null) return;
  LS.set("pe27wa:" + slug(nome), v.trim()); ctGravar(waChave(nome), {nome, funcao: waFuncao(nome) || undefined, whatsapp: v.trim()}); depsDe(nome).forEach(k => LS.set("pe27cv:" + k, Object.assign(CV(k), {tel: v.trim()})));
  pessoas(); if (pSel) liderCard(pSel); toastApp(v.trim() ? "WhatsApp salvo" : "WhatsApp removido"); });

/* ===== Folha inferior: arrastar para baixo fecha (padrão iOS) ===== */
{ const f = $("#estSh"); let y0 = null, dy = 0;
  f.addEventListener("touchstart", e => { if (!f.classList.contains("on") || f.scrollTop > 0 || e.target.closest("input,textarea,select")) return; y0 = e.touches[0].clientY; dy = 0; }, {passive: true});
  f.addEventListener("touchmove", e => { if (y0 === null) return; dy = e.touches[0].clientY - y0; if (dy < 0) { dy = 0; return; } if (dy > 8) { f.classList.add("arr"); f.style.transform = `translateY(${dy}px)`; } }, {passive: true});
  const fim = () => { if (y0 === null) return; y0 = null; f.classList.remove("arr"); f.style.transform = "";
    if (dy > 110) { const x = f.querySelector('[data-sh="ok"]'); if (x) x.click(); else { f.classList.remove("on"); f.setAttribute("aria-hidden", "true"); document.querySelectorAll("#pBlocos .sel").forEach(z => z.classList.remove("sel")); } } dy = 0; };
  f.addEventListener("touchend", fim); f.addEventListener("touchcancel", fim); }
/* evita toque duplo acidental em botões que disparam rede */
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button[type=submit]"); if (!b) return; if (b.dataset.t1 && Date.now() - b.dataset.t1 < 450) { e.preventDefault(); e.stopPropagation(); return; } b.dataset.t1 = Date.now(); }, true);

/* ===== Toque limpo no app dos pastores =====
   As artes do carrossel deixam de ser links "de verdade": o iPhone não abre mais a prévia branca ao segurar o dedo
   nem escurece o cartão quando o dedo só está rolando. Um toque simples continua abrindo o link. */
function semPrevia(box) { box.querySelectorAll("a.ds[href], .ds a[href]").forEach(a => { a.dataset.href = a.getAttribute("href"); a.removeAttribute("href"); a.setAttribute("role", "link"); }); }
if (!DEV) {
  const dst = $("#pDst");
  if (dst) { semPrevia(dst); dst.addEventListener("click", e => { const a = e.target.closest && e.target.closest("[data-href]"); if (!a || EST) return; e.preventDefault(); window.open(a.dataset.href, "_blank", "noopener"); }); }
  document.addEventListener("contextmenu", e => { if (!(e.target.closest && e.target.closest("input, textarea, [contenteditable]"))) e.preventDefault(); });
}

/* ===== Escolher dos contatos do celular (Android/Chrome): botão só nos campos de WhatsApp dos pastores (Igrejas ANP e RCA), para cruzar com o cadastro.
   O app recebe só o contato escolhido (nome e telefone), nunca a agenda inteira. No iPhone o navegador não permite: o botão não aparece. ===== */
if ("contacts" in navigator && navigator.contacts && typeof navigator.contacts.select === "function") {
  const CT_IC = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.4"/><path d="M5.5 19.5c.7-3.4 3.3-5.5 6.5-5.5s5.8 2.1 6.5 5.5"/></svg>';
  const poe = (i, v) => { if (!i || !v) return; i.value = v; i.dispatchEvent(new Event("input", {bubbles: true})); };
  const ctBotoes = root => (root.querySelectorAll ? root : document).querySelectorAll('input[type="tel"][data-pc="w"]:not([data-ctok]), #rcW:not([data-ctok]), input[data-rcw]:not([data-ctok])').forEach(i => { i.dataset.ctok = 1;
    const b = document.createElement("button"); b.type = "button"; b.className = "ctt"; b.innerHTML = CT_IC + "Escolher dos contatos"; i.after(b); });
  ctBotoes(document); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) ctBotoes(n.matches && n.matches('input[type="tel"]') ? n.parentNode : n); }))).observe(document.body, {childList: true, subtree: true});
  document.addEventListener("click", async e => { const b = e.target.closest && e.target.closest(".ctt"); if (!b) return; const i = b.previousElementSibling; if (!i || i.type !== "tel") return;
    let c; try { [c] = await navigator.contacts.select(["name", "tel"], {multiple: false}); } catch (x) { return; } if (!c) return;
    const tel = (c.tel || [])[0] || "", nome = ((c.name || [])[0] || "").trim(); if (!tel) { toastApp("Esse contato não tem telefone"); return; }
    // nome vai junto só se o campo de nome ao lado estiver vazio
    const campoNome = i.dataset.pk ? i.closest("details,div")?.querySelector(`input[data-pk="${CSS.escape(i.dataset.pk)}"][data-pc="n"]`) : i.id === "rcW" ? $("#rcN") : null;
    if (campoNome && !campoNome.value.trim()) poe(campoNome, nome);
    poe(i, tel.replace(/^\+?55\s*/, "").trim()); i.dispatchEvent(new Event("change", {bubbles: true})); toastApp("Contato escolhido: " + (nome || tel)); });
}
