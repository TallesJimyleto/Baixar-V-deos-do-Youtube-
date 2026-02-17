from flask import Flask, render_template, request, send_file
import yt_dlp
import os
import re

app = Flask(__name__)

# 📁 Pasta de downloads
DOWNLOAD_FOLDER = "downloads"
os.makedirs(DOWNLOAD_FOLDER, exist_ok=True)

# 🔧 Remove caracteres inválidos do nome do arquivo
def limpar_nome(nome):
    return re.sub(r'[\\/*?:"<>|]', "", nome)

# 🌐 Página inicial
@app.route("/")
def index():
    return render_template("index.html")


@app.route("/info", methods=["POST"])
def info_video():
    url = request.form.get("url")

    if not url:
        return {"erro": "URL inválida"}, 400

    ydl_opts = {
        "quiet": True,
        "skip_download": True
    }

    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=False)

    formato_por_resolucao = {}

    for f in info.get("formats", []):
        if f.get("height") and f.get("vcodec") != "none":
            altura = f["height"]
            vcodec = f.get("vcodec", "")
            acodec = f.get("acodec", "")
            fps = f.get("fps", 30)

            codec_nome = "h264" if "avc" in vcodec else vcodec
            audio = "vídeo+áudio" if acodec != "none" else "vídeo"

            label = f"{altura}p • {codec_nome} • {fps}fps • {audio}"

            # prioridades: h264 + áudio
            if altura not in formato_por_resolucao:
                formato_por_resolucao[altura] = {
                    "itag": f["format_id"],
                    "label": label,
                    "vcodec": vcodec,
                    "acodec": acodec,
                    "fps": fps
                }
            elif "avc" in vcodec and acodec != "none":
                formato_por_resolucao[altura] = {
                    "itag": f["format_id"],
                    "label": label,
                    "vcodec": vcodec,
                    "acodec": acodec,
                    "fps": fps
                }

    formatos = list(formato_por_resolucao.values())
    formatos.sort(key=lambda x: int(x["label"].split("p")[0]))

    return {
        "titulo": info.get("title"),
        "thumbnail": info.get("thumbnail"),
        "formatos": formatos
    }


# ⬇️ Rota de download
@app.route("/download", methods=["POST"])
def download():
    url = request.form.get("url")
    tipo = request.form.get("tipo")
    itag = request.form.get("itag")
    preset = request.form.get("preset", "medium")

    if not url:
        return "URL inválida", 400

    # 🎯 DOWNLOAD COM QUALIDADE ESCOLHIDA (itag)
    if itag:
        ydl_opts = {
            "format": f"{itag}+bestaudio[acodec^=mp4a]/mp4",
            "merge_output_format": "mp4",
            "outtmpl": f"{DOWNLOAD_FOLDER}/%(title)s.%(ext)s",
            "quiet": True,
            "socket_timeout": 60,
            "retries": 10,
            "file_access_retries": 10,
            "fragment_retries": 10,
            "concurrent_fragment_downloads": 1,
            "postprocessor_args": ["-preset", preset],
        }

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)

        filename = ydl.prepare_filename(info)
        nome_limpo = limpar_nome(os.path.basename(filename))
        caminho_final = os.path.join(DOWNLOAD_FOLDER, nome_limpo)

        if filename != caminho_final:
            os.rename(filename, caminho_final)

        return send_file(
            caminho_final,
            as_attachment=True,
            download_name=nome_limpo,
            mimetype="video/mp4"
        )

    # 🎧 SOMENTE ÁUDIO (MP3)
    if tipo == "audio":
        ydl_opts = {
            "format": "bestaudio",
            "outtmpl": f"{DOWNLOAD_FOLDER}/%(title)s.%(ext)s",
            "quiet": True,
            "postprocessors": [{
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3"
            }]
        }

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)

        filename = ydl.prepare_filename(info)
        nome_limpo = limpar_nome(os.path.basename(filename))
        caminho_final = os.path.join(DOWNLOAD_FOLDER, nome_limpo)

        if filename != caminho_final:
            os.rename(filename, caminho_final)

        return send_file(caminho_final, as_attachment=True)

    # 🎞 VÍDEO SEM ÁUDIO + 🎧 ÁUDIO SEPARADO
    elif tipo == "video_sem_audio":
        # 📹 Vídeo sem áudio
        ydl_video_opts = {
            "format": "bestvideo[vcodec^=avc1]",
            "outtmpl": f"{DOWNLOAD_FOLDER}/video_%(title)s.%(ext)s",
            "quiet": True
        }

        # 🎧 Áudio separado (MP3)
        ydl_audio_opts = {
            "format": "bestaudio",
            "outtmpl": f"{DOWNLOAD_FOLDER}/audio_%(title)s.%(ext)s",
            "quiet": True,
            "postprocessors": [{
                "key": "FFmpegExtractAudio",
                "preferredcodec": "mp3"
            }]
        }

        with yt_dlp.YoutubeDL(ydl_video_opts) as ydl:
            ydl.extract_info(url, download=True)

        with yt_dlp.YoutubeDL(ydl_audio_opts) as ydl:
            ydl.extract_info(url, download=True)

        return "✅ Vídeo e áudio baixados separadamente", 200

    # 🎥 VÍDEO + ÁUDIO JUNTOS (PADRÃO)
    else:
        ydl_opts = {
            "format": "bv*[vcodec^=avc1]+ba[acodec^=mp4a]/mp4",
            "merge_output_format": "mp4",
            "outtmpl": f"{DOWNLOAD_FOLDER}/%(title)s.%(ext)s",
            "quiet": True
        }

        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)

        filename = ydl.prepare_filename(info)
        nome_limpo = limpar_nome(os.path.basename(filename))
        caminho_final = os.path.join(DOWNLOAD_FOLDER, nome_limpo)

        if filename != caminho_final:
            os.rename(filename, caminho_final)

        return send_file(caminho_final, as_attachment=True)


# ▶️ Inicia o servidor
if __name__ == "__main__":
    app.run(debug=False)
