const SUPABASE_URL = "https://rrsrpuinegsugpkpjqjk.supabase.co";
const SUPABASE_KEY = "sb_publishable_czOkclUth1KCPz9FFiw2fg_9ghWcbdG";
const XUPA = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const COUNTRIES = [
  { flag: "🇧🇷", code: "+55", name: "Brasil", mask: "(##) #####-####" },
  { flag: "🇿🇦", code: "+27", name: "África do Sul", mask: "## ### ####" },
  { flag: "🇩🇪", code: "+49", name: "Alemanha", mask: "#### #######" },
  { flag: "🇦🇷", code: "+54", name: "Argentina", mask: "(##) ####-####" },
  { flag: "🇦🇺", code: "+61", name: "Austrália", mask: "### ### ###" },
  { flag: "🇦🇹", code: "+43", name: "Áustria", mask: "### #######" },
  { flag: "🇧🇪", code: "+32", name: "Bélgica", mask: "### ## ## ##" },
  { flag: "🇧🇴", code: "+591", name: "Bolívia", mask: "# ### ####" },
  { flag: "🇨🇦", code: "+1", name: "Canadá", mask: "(###) ###-####" },
  { flag: "🇨🇱", code: "+56", name: "Chile", mask: "# #### ####" },
  { flag: "🇨🇳", code: "+86", name: "China", mask: "### #### ####" },
  { flag: "🇨🇴", code: "+57", name: "Colombia", mask: "### ### ####" },
  { flag: "🇰🇷", code: "+82", name: "Coréia do Sul", mask: "##-####-####" },
  { flag: "🇨🇷", code: "+506", name: "Costa Rica", mask: "#### ####" },
  { flag: "🇩🇰", code: "+45", name: "Dinamarca", mask: "## ## ## ##" },
  { flag: "🇪🇨", code: "+593", name: "Equador", mask: "## ### ####" },
  { flag: "🇦🇪", code: "+971", name: "Emirados Árabes", mask: "## ### ####" },
  { flag: "🇪🇸", code: "+34", name: "Espanha", mask: "### ## ## ##" },
  { flag: "🇺🇸", code: "+1", name: "Estados Unidos", mask: "(###) ###-####" },
  { flag: "🇫🇮", code: "+358", name: "Finlandia", mask: "## ### ####" },
  { flag: "🇫🇷", code: "+33", name: "França", mask: "# ## ## ## ##" },
  { flag: "🇬🇷", code: "+30", name: "Grécia", mask: "### ### ####" },
  { flag: "🇳🇱", code: "+31", name: "Holanda", mask: "# ########" },
  { flag: "🇭🇰", code: "+852", name: "Hong Kong", mask: "#### ####" },
  { flag: "🇭🇺", code: "+36", name: "Hungria", mask: "## ### ####" },
  { flag: "🇮🇳", code: "+91", name: "India", mask: "##### #####" },
  { flag: "🇮🇪", code: "+353", name: "Irlanda", mask: "## ### ####" },
  { flag: "🇮🇱", code: "+972", name: "Israel", mask: "##-###-####" },
  { flag: "🇮🇹", code: "+39", name: "Itália", mask: "### ### ####" },
  { flag: "🇯🇵", code: "+81", name: "Japão", mask: "##-####-####" },
  { flag: "🇱🇧", code: "+961", name: "Líbano", mask: "## ### ###" },
  { flag: "🇱🇺", code: "+352", name: "Luxemburgo", mask: "### ### ###" },
  { flag: "🇲🇽", code: "+52", name: "Mexico", mask: "### ### ####" },
  { flag: "🇲🇨", code: "+377", name: "Monaco", mask: "## ## ## ##" },
  { flag: "🇳🇴", code: "+47", name: "Noruega", mask: "### ## ###" },
  { flag: "🇵🇦", code: "+507", name: "Panama", mask: "####-####" },
  { flag: "🇵🇾", code: "+595", name: "Paraguai", mask: "### ######" },
  { flag: "🇵🇪", code: "+51", name: "Peru", mask: "### ### ###" },
  { flag: "🇵🇱", code: "+48", name: "Polônia", mask: "### ### ###" },
  { flag: "🇵🇷", code: "+1939", name: "Porto Rico", mask: "###-####" },
  { flag: "🇵🇹", code: "+351", name: "Portugal", mask: "### ### ###" },
  { flag: "🇶🇦", code: "+974", name: "Quatar", mask: "#### ####" },
  { flag: "🇬🇧", code: "+44", name: "Reino Unido", mask: "#### ######" },
  { flag: "🇷🇺", code: "+7", name: "Russia", mask: "(###) ###-##-##" },
  { flag: "🇸🇬", code: "+65", name: "Singapura", mask: "#### ####" },
  { flag: "🇸🇾", code: "+963", name: "Síria", mask: "### ### ###" },
  { flag: "🇸🇪", code: "+46", name: "Suécia", mask: "##-### ## ##" },
  { flag: "🇨🇭", code: "+41", name: "Suíça", mask: "## ### ## ##" },
  { flag: "🇹🇷", code: "+90", name: "Turquia", mask: "(###) ### ####" },
  { flag: "🇺🇦", code: "+380", name: "Ucrânia", mask: "## ### ## ##" },
  { flag: "🇺🇾", code: "+598", name: "Uruguai", mask: "# ### ## ##" },
  { flag: "🇻🇪", code: "+58", name: "Venezuela", mask: "###-#######" },
];
const DAY_KEYS = ["DOM", "SEG", "TER", "QUA", "QUI", "SEX", "SAB"];
const MONTH_SHORT = ["JAN","FEV","MAR","ABR","MAI","JUN","JUL","AGO","SET","OUT","NOV","DEZ"];
const STATUS_CYCLE = ["⚪️", "🟢", "🔵", "🔴"];
const AVULSA_STATUS_CYCLE = ["🟣", "🔵", "🔴"];
const TODAY = new Date();
const WHEEL_TIMES = 
[
    "06:00", "06:15", "06:30", "06:45",
    "07:00", "07:15", "07:30", "07:45",
    "08:00", "08:15", "08:30", "08:45",
    "09:00", "09:15", "09:30", "09:45",
    "10:00", "10:15", "10:30", "10:45",
    "11:00", "11:15", "11:30", "11:45",
    "12:00", "12:15", "12:30", "12:45",
    "13:00", "13:15", "13:30", "13:45",
    "14:00", "14:15", "14:30", "14:45",
    "15:00", "15:15", "15:30", "15:45",
    "16:00", "16:15", "16:30", "16:45",
    "17:00", "17:15", "17:30", "17:45",
    "18:00", "18:15", "18:30", "18:45",
    "19:00", "19:15", "19:30", "19:45",
    "20:00", "20:15", "20:30", "20:45",
    "21:00", "21:15", "21:30", "21:45",
    "22:00", "22:15", "22:30", "22:45",
    "23:00", "23:15", "23:30", "23:45",
];

//Array.from({ length: 2000 }, (_, i) => i * 5); // R$ 0 to R$ 995
const WHEEL_PRICES = 
[
    "R$ 50",  "R$ 55",  "R$ 60",  "R$ 65",  "R$ 70",  "R$ 75",  "R$ 80",  "R$ 85",  "R$ 90",  "R$ 95",
    "R$ 100", "R$ 105", "R$ 110", "R$ 115", "R$ 120", "R$ 125", "R$ 130", "R$ 135", "R$ 140", "R$ 145", 
    "R$ 150", "R$ 155", "R$ 160", "R$ 165", "R$ 170", "R$ 175", "R$ 180", "R$ 185", "R$ 190", "R$ 195", 
    "R$ 200", "R$ 205", "R$ 210", "R$ 215", "R$ 220", "R$ 225", "R$ 230", "R$ 235", "R$ 240", "R$ 245", 
    "R$ 250", "R$ 255", "R$ 260", "R$ 265", "R$ 270", "R$ 275", "R$ 280", "R$ 285", "R$ 290", "R$ 295", 
    "R$ 300", "R$ 305", "R$ 310", "R$ 315", "R$ 320", "R$ 325", "R$ 330", "R$ 335", "R$ 340", "R$ 345", 
    "R$ 350", "R$ 355", "R$ 360", "R$ 365", "R$ 370", "R$ 375", "R$ 380", "R$ 385", "R$ 390", "R$ 395", 
    "R$ 400", "R$ 405", "R$ 410", "R$ 415", "R$ 420", "R$ 425", "R$ 430", "R$ 435", "R$ 440", "R$ 445", 
    "R$ 450", "R$ 455", "R$ 460", "R$ 465", "R$ 470", "R$ 475", "R$ 480", "R$ 485", "R$ 490", "R$ 495", 
    "R$ 500", "R$ 505", "R$ 510", "R$ 515", "R$ 520", "R$ 525", "R$ 530", "R$ 535", "R$ 540", "R$ 545", 
    "R$ 550", "R$ 555", "R$ 560", "R$ 565", "R$ 570", "R$ 575", "R$ 580", "R$ 585", "R$ 590", "R$ 595", 
    "R$ 600", "R$ 605", "R$ 610", "R$ 615", "R$ 620", "R$ 625", "R$ 630", "R$ 635", "R$ 640", "R$ 645", 
    "R$ 650", "R$ 655", "R$ 660", "R$ 665", "R$ 670", "R$ 675", "R$ 680", "R$ 685", "R$ 690", "R$ 695", 

];
    
console.log(WHEEL_PRICES[129]);
const  root = document.documentElement;
const CORES = ['cor1', 'cor2', 'cor3'];

const state = 
{
  settings: 
  {
    cor1: "#ff7a01",
    cor2: "#be38f3",
    cor3: "#4e4e4e",    
    trainer_name: "Bea Meinhardt Cazula",
    trainer_subtitle: "FITNESS & PERSONAL TRAINER",
    default_price: 150,
    class_duration: 60,
    show_weekends: false,
    fechamento_msg: "Obrigada! ☺️🙏 Bora pra mais um mês!!",
    birthday_msg: "Feliz aniversário! 🎉🎂 Tudo de bom hoje e sempre!"
  },
  clients: [],
  attendanceLogs: [],
  singleClasses: [],
  payments: [],
  selectedDate: TODAY,
  viewYear: TODAY.getFullYear(),
  viewMonth: TODAY.getMonth(),
  isCalendarCollapsed: false,
  editingClientId: null,
  cardColor: getCardColor(),
  fechamentoMode: "mes",
  fechamentoMonth: TODAY.getMonth(),
  fechamentoYear: TODAY.getFullYear(),
  expandedFechamentoKeys: new Set(),
  selectedCountry: COUNTRIES[0],
  activeMsgKey: null
};


function getCssVar(name)
{
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

function getCardColor()
{
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--card-color")
    .trim();
}

function setCardColor(color)
{
  document.documentElement.style.setProperty("--card-color", color);
  state.cardColor = color;
}


function syncColorsToCSS() {
  for (const cor of CORES) {
    document.documentElement.style.setProperty(`--${cor}`, state.settings[cor]);
    //document.getElementById(`set-${cor}`).value = state.settings[cor];
  }
}

/*
function applyThemeColors() {
  const root = document.documentElement.style;



  const cor1 = state.settings.cor1 || DEFAULT_COLORS.cor1;
  const cor2 = state.settings.cor2 || DEFAULT_COLORS.cor2;
  const cor3 = state.settings.cor3 || DEFAULT_COLORS.cor3;

  root.setProperty("--cor1", cor1);
  root.setProperty("--cor1-text", getContrastColor(cor1));
  root.setProperty("--cor2", cor2);
  root.setProperty("--cor2-text", getContrastColor(cor2));
  root.setProperty("--cor3", cor3);

  const metaTheme = document.getElementById("meta-theme-color");
  if (metaTheme) metaTheme.setAttribute("content", cor1);
  const c1 = document.getElementById("set-cor1");
  const c2 = document.getElementById("set-cor2");
  const c3 = document.getElementById("set-cor3");
  if (c1) c1.value = cor1;
  if (c2) c2.value = cor2;
  if (c3) c3.value = cor3;
  
}
*/

/*
function aplica3Cores(valores)
{
    cores.forEach((cor) =>
    {
        if (!valores[cor]) return;
        root.style.setProperty(`--${cor}`, valores[cor]);
        document.getElementById(`set-${cor}`).value = valores[cor];
    });
    
}
    */

function buildWheel(colEl, items, formatter = v => v)
{
  colEl.innerHTML = items.map(v => `<div class="wheel-item" data-val="${v}">${formatter(v)}</div>`).join('');
}

async function saveSettings(partial)
{
  state.settings = { ...state.settings, ...partial };
  await sb.from("trainer_settings").upsert({ id: 1, ...state.settings });
  const metaTheme = document.getElementById("meta-theme-color");
  if (metaTheme) metaTheme.setAttribute("content", DEFAULT_THEME.cor1);
}
