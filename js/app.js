
    const SUPABASE_URL = "https://rrsrpuinegsugpkpjqjk.supabase.co";
    const SUPABASE_KEY = "sb_publishable_czOkclUth1KCPz9FFiw2fg_9ghWcbdG";

    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

    const form = document.getElementById("note-form");
    const input = document.getElementById("note-input");
    const statusEl = document.getElementById("status");
    const listEl = document.getElementById("notes-list");
    const bot = document.getElementById("fora");
    

    async function loadNotes() {
      statusEl.textContent = "Loading...";
      const { data, error } = await db
        .from("notes")
        .select("id, content, created_at")
        .order("id", { ascending: false });

      if (error) {
        statusEl.textContent = "Read error: " + error.message;
        return;
      }

      listEl.innerHTML = "";
      for (const row of data) {
        const li = document.createElement("li");
        const text = document.createElement("div");
        text.textContent = row.content;

        const time = document.createElement("small");
        time.textContent = new Date(row.created_at).toLocaleString();

        li.append(text, time);
        listEl.append(li);
      }

      statusEl.textContent = data.length ? "" : "No rows yet.";
    }


    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const content = input.value.trim();
      if (!content) return;

      statusEl.textContent = "Saving...";
      const { error } = await db.from("notes").insert({ content });

      if (error) {
        statusEl.textContent = "Write error: " + error.message;
        return;
      }

      input.value = "";
      await loadNotes();
    });


    form.addEventListener("click", (e) => {
      console.log("TESTA");
    });

    loadNotes();