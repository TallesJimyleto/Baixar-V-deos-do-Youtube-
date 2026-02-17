let controller = null;
let UrlvideoAtual = "";
let downloadEmAndamento = false;

function resetBuscar(){
    document.getElementById("videoInfo").style.display = "none";
    document.getElementById("thumb").src = "";
    document.getElementById("titulo").innerHTML = "";

    const select = document.getElementById("qualidade");
    select.innerHTML = '<option value="">Selecionar a Qualidade</option>';

    document.getElementById("btnCancelar").disabled = true;
    document.getElementById("status").innerText = "";

    if (controller){
        controller.abort();
        controller = null;
    }
}


function buscarInfo(){
    resetBuscar();
    setLoading(true);

    
    const inputUrl = document.getElementById("videoUrl");
    const status = document.getElementById("status");

    const url = inputUrl.value.trim();

    
    if (!url){
        status.innerHTML = "❌ Cole a URL primeiro";
        setLoading(false);
        return;
    }
    
    //Guarda URL
    UrlvideoAtual = url
    
    // Limpar Link 
    // O problema  esta  aquiiiiiiiiiiiiiiiiiiiiiii!
    inputUrl.value = ""; 
    
    status.innerText = "🔍 Buscar Informação..."
    
    const formData = new FormData();
    formData.append("url", UrlvideoAtual);
    
    fetch("/info", {
        method: "POST",
        body: formData
    })
    .then(res => res.json())
    .then(data => {
        if (data.erro){
            status.innerText = "❌ Erro ao Buscar Vídeo";
            setLoading(false);
            return;
        }
                
       
        document.getElementById("videoInfo").style.display = "block";
        document.getElementById("thumb").src = data.thumbnail;
        document.getElementById("titulo").innerHTML = data.titulo;
        
        // Linpar select
        const  select = document.getElementById("qualidade");
        select.innerHTML = "";
        
        // OPÇÃO PADRÃO
        const defaultOption = document.createElement("option");
        defaultOption.value = "";
        defaultOption.innerText = "Selecionar a Qualidade";
        select.appendChild(defaultOption);
        
        // Somente  Áudio 
        const audioOption = document.createElement("option");
        audioOption.value = "audio";
        audioOption.innerText = "🎧 Somente áudio (MP3)";
        audioOption.dataset.tipo = "audio";
        select.appendChild(audioOption);
        
        //Somente opsição de Vídeo 
        data.formatos.forEach(f => {
            const option = document.createElement("option");
            option.value = f.itag;
            option.innerText = f.label;

            // Dados  Extras para baixar  Vídeo
            option.dataset.vcodec = f.vcodec;
            option.dataset.acodec = f.acodec;
            option.dataset.fps = f.fps;
            select.appendChild(option);
        });


        status.innerText = "✅ Vídeo Encontrado";
        setLoading(false);
    })
     .catch(() => {
        status.innerText = "❌ Erro de Conexão";
        setLoading(false);
    });

   
}

function baixarComQualidade(){
    const status = document.getElementById("status");
    const qualidade  = document.getElementById("qualidade");
    
    // Usa URL SALVA
    const url = UrlvideoAtual

    if (!url){
        status.innerHTML = "❌ Nenhum vídeo carregado"
        return
    }
    
    if (!qualidade.value){
        status.innerText = "❌ Selecione uma Qualidade";
        return;
    }

    
    const opt = qualidade.options[qualidade.selectedIndex];
    
    if (opt.value === "audio"){
        baixarAudio(url);
        return;
    }
    
    status.innerText = "⬇️ Baixar Vídeo Com Qualidade...";
   
    if(controller){
        controller.abort()
    };

    const vcodec = opt.dataset.vcodec || "";
    const fps = parseInt(opt.dataset.fps || "30");

    // PRESET AUTOMÁTICO
    let preset = "medium";
    if (vcodec.includes("vp9") || vcodec.includes("av1") || fps >= 60){
        preset = "veryfast";
    };


    const formData = new FormData();
    formData.append("url", url);
    formData.append("itag", opt.value);
    formData.append("preset",preset);

        // Controller  Do  Cancelar 

    controller =  new AbortController();
    downloadEmAndamento = true;
    document.getElementById("btnCancelar").disabled = false;

    fetch("/download", {
        method: "POST",
        body: formData,
        signal: controller.signal
    })
    .then(response => {
        let filename = "Video.mp4";
        const disposition = response.headers.get("Content-Disposition");

        if (disposition && disposition.includes("filename=")){
            filename = disposition.split("filename=")[1].replace(/"/g, "");
        }

        return response.blob().then(blob => ({blob, filename}));
   
    })
    .then(({ blob, filename}) => {
        const link = document.createElement("a");
        const urlBlob = window.URL.createObjectURL(blob);

        link.href = urlBlob;
        link.download = filename;
        document.body.appendChild(link);
        link.click();

        link.remove();
        URL.revokeObjectURL(urlBlob);
        status.innerText = "✅ Dowload concluido";        
    })
    .catch(err => {
        if (err.name === "AbortError"){
            status.innerText = "⛔ Download cancelar";
        } else {
            status.innerText = "❌ Erro no download";
        }
    })
     .finally(() => {
        downloadEmAndamento = false;
        document.getElementById("btnCancelar").disabled = true;
        controller = null;
    });

}

    function baixarAudio(url){
        const status = document.getElementById("status");

        if (!url){
            status.innerText = "❌ Nenhum vídeo carregado"
            return
        }

        if (controller){
            controller.abort();
        }

        status.innerText = "⬇️ Baixar áudio...";

        const formData = new FormData();
        formData.append("url", url);
        formData.append("tipo", "audio");

        controller = new AbortController();
        document.getElementById("btnCancelar").disabled = false;

        fetch("/download", {
            method: "POST",
            body: formData,
            signal: controller.signal
        })
        .then(response => {
            let filename = "audio.mp3";
            const disposition = response.headers.get("Content-Disposition");

            if (disposition && disposition.includes("filename=")){
                filename = disposition.split("filename=")[1].replace(/"/g, "");
            }
            return response.blob().then(blob => ({blob, filename}));
        })
        .then(({ blob, filename}) => {
            const link = document.createElement("a");
            const urlBlob = URL.createObjectURL(blob);

            link.href = urlBlob;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(urlBlob);

            status.innerText = "✅ Áudio baixar com sucesso";
        })
        .catch(err => {
            if (err.name === "AbortError"){
                status.innerText = "⛔ Download cancelado"
            }else {
                status.innerText = "❌ Erro ao baixar áudio"
            }
        })
        .finally(() =>{
            document.getElementById("btnCancelar").disabled = true;
            controller = null;
        });
    }

    function cancelarDowload(){
        if (controller) {
            controller.abort();
            controller = null;
            document.getElementById("status").innerText = "⛔ Download cancelar";
            document.getElementById("btnCancelar").disabled = true;
        }
    };