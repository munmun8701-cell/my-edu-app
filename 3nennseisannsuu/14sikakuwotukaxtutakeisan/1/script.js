<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>□を使って場面を式に表そう</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header>
    <h1>□を使って 場面を式に表そう</h1>
    <p>じぶんで 図やスライダーをうごかして、□の数の見つけ方をノートにまとめよう！</p>
  </header>

  <div class="tabs">
    <button class="tab-btn active" data-target="tab1">① 場面を式に表そう</button>
    <button class="tab-btn" data-target="tab2">② しほの考え（あてはめ）</button>
    <button class="tab-btn" data-target="tab3">③ こうたの考え（線分図）</button>
  </div>

  <main>
    <!-- タブ1：場面をそのまま式に表す -->
    <section id="tab1" class="tab-content active">
      <h2>お話のとおりに、場面を式に表してみよう。</h2>
      
      <div class="instruction">
        <p>「学級文庫に、本が<strong>38さつ</strong>あります。新しい本を<strong>何さつか</strong>買いました。本は<strong>全部で50さつ</strong>になりました。」</p>
        <p style="margin-top: 10px; font-size: 0.95em; color: #555;">※わからない数を<strong>□</strong>として、お話のじゅんに式をつくってみよう。</p>
      </div>
      
      <div class="simulator-area">
        <div class="word-equation">
          <div class="word-box">はじめにあった数</div>
          <div class="math-sign">＋</div>
          <div class="word-box highlight-box">買った数</div>
          <div class="math-sign">＝</div>
          <div class="word-box">全部の数</div>
        </div>

        <div class="question-area" style="margin-top: 20px; text-align: center;">
          <div class="q-inputs" style="justify-content: center;">
            <input type="text" id="t1-start" class="num-input">
            <span class="math-sign">＋</span>
            <input type="text" id="t1-bought" class="num-input highlight-input" placeholder="□" readonly value="□">
            <span class="math-sign">＝</span>
            <input type="text" id="t1-total" class="num-input">
          </div>
          
          <div style="margin-top: 25px;">
            <button id="btn-check1" class="action-btn">たしかめる</button>
            <div id="result1" class="result-message"></div>
          </div>
        </div>
      </div>

      <div class="character-box">
        <img src="https://api.iconify.design/noto:boy-light-skin-tone.svg" alt="みさき" class="char-icon">
        <div class="char-text">
          <p>たし算の式が、学級文庫にある全部の本の数を表しているね。<br>
          言葉の式と対応させながら、数をいれてみよう。</p>
        </div>
      </div>
    </section>

    <!-- タブ2：しほの考え（順番にあてはめる） -->
    <section id="tab2" class="tab-content">
      <h2>□にあてはまる数をもとめよう（しほの考え）</h2>
      <div class="instruction">
        <p>□の中に、いろいろな数をあてはめて、答えが<strong>50</strong>になる数をさがそう！<br>
        下のスライダーを動かして、□の数を変えてみよう。</p>
      </div>

      <div class="control-panel text-center">
        <div class="slider-group" style="justify-content: center;">
          <label for="shiho-slider">□にいれる数： <strong><span id="shiho-val" class="highlight-text">10</span></strong></label>
          <input type="range" id="shiho-slider" min="1" max="20" value="10" step="1">
        </div>
      </div>

      <div class="simulator-area text-center">
        <div class="calculation-display">
          38 ＋ <span id="shiho-square" class="square-box">10</span> ＝ <span id="shiho-result" class="calc-result">48</span>
        </div>
        <div id="shiho-feedback" class="result-message" style="margin-top: 20px;">50にならないね…。もう少し大きい数かな？</div>
      </div>

      <div class="character-box">
        <img src="https://api.iconify.design/noto:girl-light-skin-tone.svg" alt="しほ" class="char-icon">
        <div class="char-text">
          <p>□の中に、10、11…と数を順番にあてはめていけば、いつか50になる数が見つかるはず！</p>
        </div>
      </div>
    </section>

    <!-- タブ3：こうたの考え（線分図）とまとめ -->
    <section id="tab3" class="tab-content">
      <h2>□にあてはまる数をもとめよう（こうたの考え）</h2>
      <div class="instruction">
        <p>線分図を見てみよう。全体の50さつから、はじめの38さつをどうすれば「□」がわかるかな？</p>
      </div>
      
      <div class="simulator-area">
        <!-- 線分図 -->
        <div class="line-diagram-wrapper">
          <div class="diagram-top-label">
            <span class="bracket-up" style="width: 76%;">はじめの38さつ</span>
            <span class="bracket-up" style="width: 24%; color: var(--highlight);">買った□さつ</span>
          </div>
          <div class="diagram-line">
            <div class="line-segment segment-known" style="width: 76%;"></div>
            <div class="line-segment segment-unknown" style="width: 24%;"></div>
            <div class="tick-mark" style="left: 0%;"></div>
            <div class="tick-mark" style="left: 76%;"></div>
            <div class="tick-mark" style="left: 100%;"></div>
          </div>
          <div class="diagram-bottom-label">
            <span class="bracket-down" style="width: 100%;">全部で50さつ</span>
          </div>
        </div>

        <div class="question-area" style="margin-top: 40px; text-align: center;">
          <p style="font-weight: bold; margin-bottom: 15px;">□をもとめる式をつくって、計算しよう。</p>
          <div class="q-inputs" style="justify-content: center;">
            <input type="text" id="t3-total" class="num-input" placeholder="全体">
            <span class="math-sign">－</span>
            <input type="text" id="t3-part" class="num-input" placeholder="部分">
            <span class="math-sign">＝</span>
            <input type="text" id="t3-ans" class="num-input highlight-input" placeholder="□">
          </div>
          
          <div style="margin-top: 25px;">
            <button id="btn-check3" class="action-btn">こたえあわせ</button>
            <div id="result3" class="result-message"></div>
          </div>
        </div>
      </div>

      <div class="character-box" style="margin-bottom: 20px;">
        <img src="https://api.iconify.design/noto:boy-light-skin-tone.svg" alt="こうた" class="char-icon">
        <div class="char-text">
          <p>図を見て、□が部分を表していることをとらえよう。全体からわかっている部分をひけば、□がわかるね！</p>
        </div>
      </div>

      <div class="character-box" id="quiz-feedback" style="display: none; border-color: var(--highlight); background-color: #fff0f5;">
        <img src="https://api.iconify.design/noto:woman-teacher-light-skin-tone.svg" alt="先生" class="char-icon">
        <div class="char-text">
          <p id="tool3-message"></p>
        </div>
      </div>
    </section>
  </main>
  <script src="script.js"></script>
<script src="/mun-access.js"></script>
</body>
</html>