// GameVault front end: a Vue 3 app that talks to the /api/games REST API.
const emptyForm = () => ({ title: '', platform: '', year: '', status: 'backlog', note: '' });

Vue.createApp({
  data() {
    return {
      games: [],       // the list is rendered from this state
      platforms: [],
      statuses: [],
      form: emptyForm(),
      filter: '',
      loading: true,
      saving: false,
      error: '',       // add-form errors
      loadError: '',   // initial load failed
      listError: '',   // delete failed
    };
  },

  computed: {
    visibleGames() {
      return this.filter ? this.games.filter((g) => g.status === this.filter) : this.games;
    },
  },

  async mounted() {
    try {
      const [games, platforms, statuses] = await Promise.all([
        this.getJson('/api/games'),
        this.getJson('/api/platforms'),
        this.getJson('/api/statuses'),
      ]);
      this.games = games;
      this.platforms = platforms;
      this.statuses = statuses;
    } catch (err) {
      this.loadError = 'Could not load games: ' + err.message;
    } finally {
      this.loading = false;
    }
  },

  methods: {
    async getJson(url) {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
      return res.json();
    },

    // POST the form as JSON, then add the server's copy (with its new id) to state.
    async addGame() {
      this.error = '';
      this.saving = true;
      try {
        const res = await fetch('/api/games', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(this.form),
        }).catch((err) => {
          // fetch only rejects when the server could not be reached at all
          throw new Error('Could not reach the server: ' + err.message);
        });
        const body = await res.json().catch(() => ({}));
        if (res.status !== 201) throw new Error(body.error || 'Could not add game');
        this.games.push(body);
        this.form = emptyForm();
      } catch (err) {
        this.error = err.message;
      } finally {
        this.saving = false;
      }
    },

    async removeGame(game) {
      if (!confirm(`Delete "${game.title}"?`)) return;
      this.listError = '';
      try {
        const res = await fetch(`/api/games/${game.id}`, { method: 'DELETE' });
        // 404 means it was already gone, so drop it from the list either way.
        if (res.status === 204 || res.status === 404) {
          this.games = this.games.filter((g) => g.id !== game.id);
        } else {
          const body = await res.json().catch(() => ({}));
          this.listError = body.error || 'Could not delete game';
        }
      } catch (err) {
        this.listError = 'Could not reach the server: ' + err.message;
      }
    },
  },
}).mount('#app');
