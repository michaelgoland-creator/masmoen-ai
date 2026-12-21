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
        [data-testid="stAppViewContainer"]{background:radial-gradient(circle at 12% 12%,rgba(255,193,92,.28),transparent 24rem),radial-gradient(circle at 88% 82%,rgba(229,107,56,.15),transparent 28rem),linear-gradient(145deg,#fffaf2,#f3ead7)}
        [data-testid="stHeader"],[data-testid="stToolbar"]{background:transparent} [data-testid="stSidebar"]{display:none} #MainMenu,footer{visibility:hidden}
        .block-container{max-width:1180px!important;padding:18px 24px 12px!important;height:calc(100vh - 55px)!important;min-height:520px!important;display:flex!important;align-items:center!important}
        .block-container > div:first-child{width:100%!important}
        [data-testid="stHorizontalBlock"]{width:100%!important;align-items:center!important;gap:48px!important;flex-wrap:nowrap!important}
        [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(1){flex:58 1 58%!important;width:58%!important;min-width:0!important}
        [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(2){flex:42 1 42%!important;width:42%!important;min-width:340px!important}
        .premium-story{padding:20px 10px}.premium-brand{display:flex;align-items:center;gap:14px;margin-bottom:48px}.premium-logo{width:68px;height:68px;border-radius:21px;display:grid;place-items:center;font-size:38px;background:linear-gradient(145deg,#f7b94b,#df6637);box-shadow:0 18px 38px rgba(174,88,42,.24);animation:premiumFloat 4s ease-in-out infinite}.premium-name{font-size:22px;font-weight:900}.premium-kicker{font-size:10px;font-weight:900;letter-spacing:2px;text-transform:uppercase;color:#a66038;margin-top:3px}.premium-story h1{font-family:"Fredoka",sans-serif;font-size:clamp(44px,5.2vw,72px);line-height:.96;letter-spacing:-3px;margin:0}.premium-story h1 span{color:#dd6638}.premium-story p{max-width:520px;color:#77695e;font-size:15px;line-height:1.75;margin:22px 0}.premium-pills{display:flex;flex-wrap:wrap;gap:9px}.premium-pill{padding:10px 12px;border:1px solid rgba(99,77,53,.12);border-radius:999px;background:rgba(255,255,255,.58);font-size:11px;font-weight:900;box-shadow:0 10px 30px rgba(81,58,38,.06);animation:pillRise .7s both}.premium-pill:nth-child(2){animation-delay:.12s}.premium-pill:nth-child(3){animation-delay:.24s}
        @keyframes premiumFloat{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-9px) rotate(2deg)}}@keyframes pillRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
        [data-testid="stVerticalBlockBorderWrapper"]{width:100%!important;max-width:440px!important;margin-left:auto!important;border-radius:24px!important;border:1px solid rgba(84,62,43,.11)!important;background:rgba(255,253,248,.86)!important;box-shadow:0 24px 64px rgba(74,52,34,.14)!important;padding:22px 24px!important;backdrop-filter:blur(24px);animation:cardIn .75s cubic-bezier(.2,.8,.2,1) both}@keyframes cardIn{from{opacity:0;transform:translateY(20px) scale(.98)}to{opacity:1;transform:none}}
        [data-testid="stTextInput"] input{height:52px!important;border-radius:15px!important;border:1px solid #dfd2c2!important;background:rgba(255,255,255,.78)!important;font-weight:700!important}[data-testid="stTextInput"] input:focus{border-color:#de8054!important;box-shadow:0 0 0 4px rgba(229,107,56,.10)!important}
        [data-testid="stButton"] button{height:54px!important;border-radius:15px!important;font-weight:900!important;transition:.18s!important}[data-testid="stButton"] button:hover{transform:translateY(-2px)!important}[data-testid="stButton"] button[kind="primary"]{background:linear-gradient(135deg,#da6740,#b94f2e)!important;border:0!important;box-shadow:0 14px 28px rgba(185,79,46,.24)!important}
        [data-testid="stColumn"]{animation:columnIn .7s both}[data-testid="stColumn"]:nth-child(2){animation-delay:.12s}@keyframes columnIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
        [data-testid="stTextInput"] input{height:44px!important}
        [data-testid="stButton"] button{height:46px!important}
        @media(max-height:780px){.block-container{padding-top:8px!important;padding-bottom:8px!important}[data-testid="stVerticalBlockBorderWrapper"]{padding:18px 22px!important}[data-testid="stTextInput"] input{height:42px!important}[data-testid="stButton"] button{height:44px!important}}
        @media(max-width:1100px){
          [data-testid="stHorizontalBlock"]{gap:20px!important}
          [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(1){flex:54 1 54%!important;width:54%!important}
          [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(2){flex:46 1 46%!important;width:46%!important;min-width:300px!important}
          .block-container{max-width:980px!important;padding-left:18px!important;padding-right:18px!important}
        }
        @media(max-width:820px){
          [data-testid="stAppViewContainer"]{overflow-y:auto!important}
          .block-container{height:auto!important;min-height:100vh!important;padding:16px 12px 28px!important;align-items:flex-start!important;overflow-y:auto!important}
          [data-testid="stHorizontalBlock"]{display:grid!important;grid-template-columns:minmax(0,1fr)!important;width:100%!important;gap:14px!important;flex-wrap:nowrap!important}
          [data-testid="stHorizontalBlock"] [data-testid="stColumn"]{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;flex:none!important}
          [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(1){flex:none!important;width:100%!important;max-width:100%!important}
          [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(2){flex:none!important;width:100%!important;max-width:100%!important}
          [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(1){order:1!important}
          [data-testid="stHorizontalBlock"] [data-testid="stColumn"]:nth-child(2){order:2!important}
          [data-testid="stVerticalBlockBorderWrapper"]{max-width:440px!important;width:100%!important;margin:0 auto!important;padding:20px!important}
        }
        @media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-iteration-count:1!important}}
        </style>
        """,
        unsafe_allow_html=True,
    )

    left, right = st.columns([1.08, .92], gap="large")
    with left:
        game_html = r"""
        <style>
        *{box-sizing:border-box}.play{height:365px;width:100%;position:relative;font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#2f2118;overflow:hidden}
        .brand{display:flex;align-items:center;gap:14px}.logo{width:68px;height:68px;border-radius:21px;display:grid;place-items:center;font-size:38px;background:linear-gradient(145deg,#f7b94b,#df6637);box-shadow:0 18px 38px rgba(174,88,42,.24);animation:float 3.8s ease-in-out infinite}.name{font-size:22px;font-weight:900}.kicker{font-size:10px;font-weight:900;letter-spacing:2px;text-transform:uppercase;color:#a66038;margin-top:3px}
        @keyframes float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-9px) rotate(2deg)}}
        .title{font-size:clamp(42px,4.3vw,62px);line-height:.94;letter-spacing:-3px;margin:22px 0 9px;font-weight:900}.title span{color:#dd6638}.copy{max-width:430px;color:#77695e;font-size:13px;line-height:1.55;margin:0 0 10px}
        .pills{display:flex;gap:7px;flex-wrap:nowrap}.pill{padding:7px 9px;border:1px solid rgba(99,77,53,.12);border-radius:999px;background:rgba(255,255,255,.58);font-size:9.5px;font-weight:900;white-space:nowrap;animation:pillIn .7s both}.pill:nth-child(2){animation-delay:.12s}.pill:nth-child(3){animation-delay:.24s}@keyframes pillIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        .arena{position:absolute;right:0;bottom:0;width:175px;height:112px;border-radius:22px;border:1px solid rgba(229,107,56,.12);background:rgba(255,255,255,.34);backdrop-filter:blur(8px);overflow:hidden;box-shadow:0 20px 44px rgba(174,88,42,.10)}
        .arenaTop{position:absolute;left:12px;top:9px;font-size:10px;font-weight:900;color:#a66038}.score{float:right;margin-left:52px;color:#dc6038}.cup{position:absolute;width:46px;height:46px;border:0;border-radius:16px;background:linear-gradient(145deg,#fff,#f6d89c);box-shadow:0 8px 18px rgba(120,78,38,.14);font-size:25px;cursor:pointer;transition:transform .12s}.cup:active{transform:scale(.78)}.cup.pop{animation:pop .28s ease-out}@keyframes pop{50%{transform:scale(1.25) rotate(8deg)}}
        .spark{position:absolute;pointer-events:none;font-size:13px;font-weight:900;color:#dc6038;animation:spark .7s forwards}@keyframes spark{to{transform:translateY(-28px) scale(.8);opacity:0}}
        @media(max-width:820px){
          .play{height:330px}.brand{justify-content:flex-start}.title{font-size:38px;letter-spacing:-2px;margin-top:16px}.arena{width:155px;height:108px;right:0;bottom:-5px}.copy{max-width:350px;font-size:12px}.pills{gap:5px}.pill{padding:6px 7px;font-size:8.5px}
        }
        @media(max-width:420px){
          .play{height:300px}.brand{transform:scale(.92);transform-origin:left top}.title{font-size:34px;margin-top:8px}.copy{max-width:310px;font-size:11.5px}.pills{max-width:270px;flex-wrap:wrap}.arena{width:132px;height:92px}.logo{width:58px;height:58px;font-size:32px}.name{font-size:19px}
        }
        @media(prefers-reduced-motion:reduce){*{animation-duration:.01ms!important;animation-iteration-count:1!important}}
        </style>
        <div class="play">
          <div class="brand"><div class="logo">☕</div><div><div class="name">MasMoen AI</div><div class="kicker">Premium Workspace</div></div></div>
          <h1 class="title">Kedai lebih rapi,<br><span>hasil lebih untung.</span></h1>
          <p class="copy">Kasir cepat, laporan jelas, stok terpantau, dan rekomendasi untung yang ramah untuk pemilik warung awam.</p>
          <div class="pills"><span class="pill">⚡ Kasir super cepat</span><span class="pill">🤖 Konsultan untung</span><span class="pill">📊 Laporan otomatis</span></div>
          <div class="arena" id="arena"><div class="arenaTop">Coba tangkap cangkir! <span class="score" id="score">0 ☕</span></div></div>
        </div>
        <script>
          const arena=document.getElementById('arena'),score=document.getElementById('score');let points=0;
          function place(cup){const maxX=Math.max(8,arena.clientWidth-54),maxY=Math.max(42,arena.clientHeight-54);cup.style.left=(8+Math.random()*maxX)+'px';cup.style.top=(38+Math.random()*Math.max(8,maxY-38))+'px'}
          function addCup(){const cup=document.createElement('button');cup.className='cup';cup.textContent=Math.random()>.5?'☕':'🧊';arena.appendChild(cup);place(cup);
            cup.onclick=(event)=>{points++;score.textContent=points+' ☕';cup.classList.remove('pop');void cup.offsetWidth;cup.classList.add('pop');const r=cup.getBoundingClientRect(),a=arena.getBoundingClientRect();const spark=document.createElement('span');spark.className='spark';spark.textContent='+1 Untung';spark.style.left=(r.left-a.left+10)+'px';spark.style.top=(r.top-a.top)+'px';arena.appendChild(spark);setTimeout(()=>spark.remove(),700);place(cup)}
            cup.onmousemove=(event)=>{if(Math.random()>.82){place(cup)}}
          }
          for(let i=0;i<3;i++)addCup();
        </script>
        """
        components.html(game_html, height=365, scrolling=False)
    with right:
        with st.container(border=True):
            st.markdown(
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">'
                '<div style="color:#62745f;font-size:11px;font-weight:900">● &nbsp; Sistem Siap</div>'
                '<div style="width:38px;height:38px;border-radius:13px;display:grid;place-items:center;background:#f5eee2">🔐</div></div>'
                '<h2 style="margin:0;font-size:30px;letter-spacing:-1px">Selamat datang 👋</h2>'
                '<p style="color:#877768;font-size:13px;margin:7px 0 20px">Masuk untuk membuka pusat kasir MasMoen.</p>',
                unsafe_allow_html=True,
            )
            username = st.text_input("Nama pengguna", placeholder="Contoh: kasir")
            password = st.text_input("Kata sandi", type="password", placeholder="Masukkan kata sandi")
            if st.button("Masuk ke Aplikasi →", use_container_width=True, type="primary"):
                secrets_username = st.secrets.get("APP_USERNAME", "kasir")
                secrets_password = st.secrets.get("APP_PASSWORD", "masmoen123")
                if username == secrets_username and password == secrets_password:
                    st.session_state.authenticated = True
                    st.session_state.user_name = username
                    st.rerun()
                else:
                    st.error("Nama pengguna atau kata sandi belum cocok.")
            if st.button("✨ Masuk sebagai Demo", use_container_width=True):
                st.session_state.authenticated = True
                st.session_state.user_name = "Demo MasMoen"
                st.rerun()
            st.caption("MasMoen AI • Aman untuk perangkat & data kedai Anda")
    return bool(st.session_state.get("authenticated", False))


if "authenticated" not in st.session_state:
    st.session_state.authenticated = False

auth_param = st.query_params.get("auth")
if auth_param:
    st.session_state.authenticated = True
    st.session_state.user_name = st.query_params.get("user", "Pengguna")

if not login_page():
    st.stop()

st.sidebar.success(f"Masuk sebagai {st.session_state.get('user_name', 'Pengguna')}")
if st.sidebar.button("Keluar", use_container_width=True):
    st.session_state.authenticated = False
    st.session_state.user_name = ""
    st.rerun()

components.html(load_embedded_app(), height=1100, scrolling=True)
