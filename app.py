from pathlib import Path

import streamlit as st
import streamlit.components.v1 as components


st.set_page_config(
    page_title="MasMoen AI",
    page_icon="☕",
    layout="wide",
    initial_sidebar_state="collapsed",
)

BASE_DIR = Path(__file__).resolve().parent
INDEX_HTML = BASE_DIR / "index.html"
CSS_FILE = BASE_DIR / "assets" / "css" / "styles.css"
JS_FILE = BASE_DIR / "assets" / "js" / "app.js"


def load_embedded_app() -> str:
    html = INDEX_HTML.read_text(encoding="utf-8")
    css = CSS_FILE.read_text(encoding="utf-8")
    js = JS_FILE.read_text(encoding="utf-8")

    html = html.replace(
        '<link rel="stylesheet" href="assets/css/styles.css" />',
        f"<style>{css}</style>",
    )
    html = html.replace(
        '<script src="assets/js/app.js"></script>',
        f"<script>{js}</script>",
    )

    redirect_script = """  <script>
    if (!sessionStorage.getItem('masmoen_session') && !new URLSearchParams(location.search).has('demo')) {
      location.replace('login.html');
    }
  </script>
"""
    html = html.replace(redirect_script, "")
    html = html.replace(
        "<body class=\"min-h-screen flex flex-col\">",
        "<body class=\"min-h-screen flex flex-col\">",
    )
    return html


def login_page() -> bool:
    if st.session_state.get("authenticated", False):
        return True

    st.markdown(
        """
        <style>
        [data-testid="stAppViewContainer"] {
            background:
                radial-gradient(circle at 10% 10%, rgba(255,193,92,.22), transparent 24rem),
                radial-gradient(circle at 90% 85%, rgba(229,107,56,.13), transparent 28rem),
                linear-gradient(145deg,#fffaf2,#f4ead7);
        }
        [data-testid="stHeader"] { background: transparent; }
        [data-testid="stSidebar"] { display:none; }
        .login-shell {
            min-height: 92vh; display:grid; place-items:center;
            font-family:"Plus Jakarta Sans",system-ui,sans-serif;
        }
        .login-card {
            width:min(420px,calc(100vw - 32px)); padding:34px; border-radius:28px;
            border:1px solid rgba(84,62,43,.11); background:rgba(255,253,248,.88);
            box-shadow:0 30px 80px rgba(74,52,34,.16);
        }
        .logo { width:64px;height:64px;border-radius:20px;display:grid;place-items:center;
            margin-bottom:18px;font-size:36px;background:linear-gradient(145deg,#f7b94b,#df6637);
            box-shadow:0 18px 38px rgba(174,88,42,.22); animation:float 4s ease-in-out infinite;
        }
        @keyframes float {50%{transform:translateY(-8px) rotate(2deg)}}
        .login-card h1 { margin:0;font-family:"Fredoka",sans-serif;color:#2f2118;font-size:34px;letter-spacing:-1px; }
        .login-card p { color:#877768;font-size:14px;line-height:1.7;margin:8px 0 20px; }
        </style>
        """,
        unsafe_allow_html=True,
    )

    left, center, right = st.columns([1, 1.25, 1])
    with center:
        st.markdown(
            '<div class="login-shell"><div class="login-card"><div class="logo">☕</div>'
            '<h1>Selamat datang 👋</h1>'
            '<p>Kedai lebih rapi, hasil lebih untung. Masuk untuk membuka pusat kasir MasMoen AI.</p></div></div>',
            unsafe_allow_html=True,
        )

        with st.container():
            username = st.text_input("Nama pengguna", placeholder="Contoh: kasir")
            password = st.text_input("Kata sandi", type="password", placeholder="Masukkan kata sandi")
            if st.button("Masuk ke Aplikasi", use_container_width=True, type="primary"):
                secrets_username = st.secrets.get("APP_USERNAME", "kasir")
                secrets_password = st.secrets.get("APP_PASSWORD", "masmoen123")
                if username == secrets_username and password == secrets_password:
                    st.session_state.authenticated = True
                    st.session_state.user_name = username
                    st.rerun()
                else:
                    st.error("Nama pengguna atau kata sandi belum cocok.")
            if st.button("Masuk sebagai Demo", use_container_width=True):
                st.session_state.authenticated = True
                st.session_state.user_name = "Demo MasMoen"
                st.rerun()
    return bool(st.session_state.get("authenticated", False))


if "authenticated" not in st.session_state:
    st.session_state.authenticated = False

if not login_page():
    st.stop()

st.sidebar.success(f"Masuk sebagai {st.session_state.get('user_name', 'Pengguna')}")
if st.sidebar.button("Keluar", use_container_width=True):
    st.session_state.authenticated = False
    st.session_state.user_name = ""
    st.rerun()

components.html(load_embedded_app(), height=1100, scrolling=True)
