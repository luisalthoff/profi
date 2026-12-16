//SUPABASE CONFIGURATION (Replace with your actual Supabase credentials)
//-------------------------------------------------------------------------
const SUPABASE_URL = "https://rrsrpuinegsugpkpjqjk.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_czOkclUth1KCPz9FFiw2fg_9ghWcbdG";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
//-------------------------------------------------------------------------

const DEFAULT_THEME = 
{
  cor1: "#B74D6F",
  cor2: "#B6EE4C",
  cor3: "#919191",
};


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
const WHEEL_TIMES = [];

for (let h = 6; h <= 22; h++) {
  ["00", "15", "30", "45"].forEach((m) =>
    WHEEL_TIMES.push(`${String(h).padStart(2, "0")}:${m}`),
  );
}WHEEL_TIMES.push("23:00");
const WHEEL_PRICES = Array.from({ length: 61 }, (_, i) => i * 5); // R$ 0 to R$ 300

const state = 
{
  settings: 
  {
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
  selectedColor: getCssSelectedColor(),
  fechamentoMode: "mes",
  fechamentoMonth: TODAY.getMonth(),
  fechamentoYear: TODAY.getFullYear(),
  expandedFechamentoKeys: new Set(),
  selectedCountry: COUNTRIES[0],
  activeMsgKey: null
};

//===============================================================

function saveTheme(theme) {
  localStorage.setItem("euTreinoTheme", JSON.stringify(DEFAULT_THEME));
}

function loadTheme() {
  const saved = localStorage.getItem("euTreinoTheme");
  return saved ? JSON.parse(saved) : DEFAULT_THEME;
}

function getCssSelectedColor()
{
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--card-color")
    .trim();
}

function setCssSelectedColor(color)
{
  document.documentElement.style.setProperty("--card-color", color);
  state.selectedColor = color;
}

async function loadAllData()
{
  try {
    const [setRes, cliRes, logRes, sinRes, payRes] = await Promise.all([
      sb.from("trainer_settings").select("*").eq("id", 1).single(),
      sb.from("clients").select("*").order("created_at", { ascending: true }),
      sb.from("attendance_logs").select("*"),
      sb.from("single_classes").select("*"),
      sb.from("payments").select("*"),
    ]);

    if (setRes.data) state.settings = { ...state.settings, ...setRes.data };
    if (cliRes.data) state.clients = cliRes.data;
    if (logRes.data) state.attendanceLogs = logRes.data;
    if (sinRes.data) state.singleClasses = sinRes.data;
    if (payRes.data) state.payments = payRes.data;
  } catch (err) {
    console.warn("Supabase sync note (verify URL/Keys):", err.message);
  }
}

async function saveSettings(partial)
{
  state.settings = { ...state.settings, ...partial };
  await sb.from("trainer_settings").upsert({ id: 1, ...state.settings });
  const metaTheme = document.getElementById("meta-theme-color");
  if (metaTheme) metaTheme.setAttribute("content", DEFAULT_THEME.cor1);
}
