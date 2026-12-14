# Astra 3D · Bohemian Rhapsody

[**Abrir o estúdio no navegador**](https://mmlo.github.io/Queen-Bohemian-Rhapsody/) · [HTML offline com áudio](https://mmlo.github.io/Queen-Bohemian-Rhapsody/Astra-Bohemian-Rhapsody-3D.html) · [MIDI](Bohemian-Rhapsody.mid) · [Análise JSON](Bohemian-Rhapsody.json)

Explore *Bohemian Rhapsody*, do Queen, a partir de uma gravação estéreo de 5min59s. O Astra desenha os instrumentos em tempo real no navegador. A câmera acompanha os trechos da música ou pode ficar no instrumento escolhido.

![Guitarra, dedilhado e tablatura](docs/guitarra.jpg)

## Ouvir e explorar

- **Original** reproduz o MP3. A posição inicial pula dois segundos de silêncio. É possível voltar ao início pela forma de onda.
- **Pistas** combina as seis pistas estéreo separadas. Use **S** para ouvir uma ou mais pistas em destaque, **M** para silenciar e o controle deslizante para ajustar o volume.
- **Recriação** sintetiza as notas estimadas com Web Audio. Para estudar uma linha do coro, escolha Vozes, pressione S e selecione o registro no mixer. As vozes sintetizadas não cantam palavras.
- **Auto** acompanha as mudanças do arranjo. Para fixar uma câmera, clique no nome do instrumento. Arraste para girar, use + e − para ajustar a distância e clique no nome da câmera para alternar ângulos. O cubo revela a malha 3D.
- **Mapa** mostra as seis pistas. Selecione uma linha para abrir o instrumento naquele instante. O painel de notas também permite buscar com um clique.
- **A–B** marca o começo e o fim de uma passagem. Clique outra vez para sair da repetição. O botão de 6 s cria uma repetição curta.
- A barra de espaço reproduz e pausa. As setas movem o cursor por cinco segundos e a tecla C alterna a câmera.

O navegador precisa de WebGL para os modelos. Caso o recurso esteja indisponível, o mapa, o painel de notas e os controles de áudio continuam acessíveis. Para usar sem conexão, salve o arquivo `Astra-Bohemian-Rhapsody-3D.html` e abra-o em um navegador atualizado. O HTML contém todos os áudios e a biblioteca 3D.

![Quatro registros vocais estimados](docs/vozes.jpg)

## O que foi medido

A análise usa o MP3 de 44,1 kHz. A separação com [Demucs](https://github.com/facebookresearch/demucs) usa o modelo de seis fontes. No início da ópera, entre 184,96 s e 194,34 s, o script transfere para o piano os acordes em staccato classificados como guitarra, com transições de 20 ms. A soma é preservada nessa operação, antes da compressão em MP3.

O [Basic Pitch](https://github.com/spotify/basic-pitch) fornece probabilidades de notas, ataques e curvas de afinação. Nas vozes, a análise considera os canais esquerdo e direito, a média e a diferença estéreo. O algoritmo distribui as notas simultâneas por até quatro registros. Na guitarra, os picos do espectro refinam as curvas. A percussão usa detecção de ataques por bandas e um marcador para o gongo em 5:49,56.

| Pista | Eventos estimados | Visualização |
| --- | ---: | --- |
| Vozes | 1.615 | Quatro microfones, harmonias e curvas de afinação |
| Piano | 2.019 | 88 teclas, mãos, martelos e cordas |
| Guitarra | 957 | Seis cordas, tablatura, casas e variações de altura |
| Baixo | 395 | Quatro cordas, mão esquerda e ataque |
| Bateria | 665 | Bumbo, caixa, chimbal, tom, prato e gongo |
| Outros | 173 | Gravador de rolos e níveis estéreo do material residual |

As pistas podem conter vazamentos e artefatos. Os registros vocais não identificam cantores individuais. Os movimentos, a digitação, a tablatura e as notas são estimativas. O modelo 3D representa o que foi inferido do áudio. A divisão em capítulos e as mudanças de câmera foram programadas para esta gravação.

![Piano no início da ópera](docs/piano.jpg)

## Formatos

- `Bohemian-Rhapsody.json` reúne 5.824 eventos. Cada linha armazena altura MIDI, início e duração em segundos, velocidade, uma curva de desvio em semitons amostrada a cada 50 ms e índice da linha. Os medidores contêm pares de níveis esquerdo/direito a cada 50 ms.
- `Bohemian-Rhapsody.mid` usa MIDI tipo 1, 480 pulsos por semínima e uma grade fixa de 120 bpm para preservar os tempos em segundos. Essa grade não mede o andamento da execução. Os marcadores seguem os capítulos. A guitarra e as vozes usam canais separados para curvas de afinação.
- `audio/` contém as seis pistas derivadas. `Bohemian-Rhapsody.mp3` é a gravação de referência.
- `src/` contém a interface, os modelos 3D, o motor de áudio e o código local do Three.js, com a licença MIT incluída.

## Compilar e verificar

A partir da raiz do projeto, execute `python tools/build.py` para gerar `index.html` e o HTML autônomo usando os arquivos já incluídos. Essa etapa usa apenas a biblioteca padrão do Python. Para o Pages, publique a raiz de `main`. Os caminhos são relativos.

Para refazer a análise, use Python 3.12, FFmpeg e os modelos indicados. Os scripts conferem os hashes SHA-256 dos modelos.

```sh
python -m pip install -r requirements.txt
mkdir -p .analysis
curl -fL https://dl.fbaipublicfiles.com/demucs/hybrid_transformer/5c90dfd2-34c22ccb.th -o .analysis/htdemucs.th
curl -fL https://raw.githubusercontent.com/spotify/basic-pitch/main/basic_pitch/saved_models/icassp_2022/nmp.onnx -o .analysis/nmp.onnx
python tools/separate.py .analysis/htdemucs.th
python tools/pitch.py .analysis/nmp.onnx .analysis
python tools/score.py .analysis
python tools/build.py
```

Os testes usam Python, Playwright e Chromium em `/usr/bin/chromium`. Execute `python tools/check.py` e `python tools/check.py offline` para exercitar ambas as edições localmente.

Projeto independente de estudo musical. A composição e a gravação pertencem aos respectivos titulares. O repositório não concede licença sobre a música.
