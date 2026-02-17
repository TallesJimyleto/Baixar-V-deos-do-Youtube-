// Código Tabs  
const tabs = document.querySelectorAll(".tab");
const subtitle = document.getElementById("subtitleText");
const input = document.getElementById("videoUrl");
const icon = document.getElementById("platformIcon");
const title = document.getElementById("mainTitle");
const btnBuscar = document.getElementById("btnBuscar");
const devMessage = document.getElementById("devMessage");

const animatedElements = [icon, title, subtitle]

const config = {
    youtube: {
        title: "Baixar vídeos do Youtube",
        subtitle: 'Cole a URL do Youtube para baixar o vídeo',
        placeholder: 'https://www.youtube.com/watch?v=...',
        icon: "https://upload.wikimedia.org/wikipedia/commons/b/b8/YouTube_Logo_2017.svg",
        alt: "Youtube",
        enabled: true
    },
    instagram: {
        title: "Baixar vídeos do Instagram", 
        subtitle: 'Cole a URL do Instagram para baixar o vídeo e fotos',
        placeholder: 'https://www.instagram.com/p/...',
        icon: "/static/img/insta.png",
        alt: "Instagram",
        enabled: false
    },
    tiktok: {
        title: "Baixar vídeos do Tiktok",
        subtitle: 'Cole a URL do Tiktok para baixar o vídeo',
        placeholder: 'https://www.tiktok.com/@user/video/...',
        icon: "https://upload.wikimedia.org/wikipedia/en/a/a9/TikTok_logo.svg",
        alt: "Tiktok",
        enabled: false 

    }
};
    // Reiniciar a animação  
    function animateChange(){
        animatedElements.forEach(el => {
            el.classList.remove("show");
            void el.offsetWidth; //Força reflow
            el.classList.add("show");
        })
    }

    // click abas

tabs.forEach(tab => {
    tab.addEventListener('click', () => {
        // Remover active de todos
        tabs.forEach(t => t.classList.remove('active'));
        

        // Ativa a clicada
        tab.classList.add("active");
        const type = tab.dataset.tab;
        const data = config[type];

        // Atualizar conteiner
        title.textContent = data.title;
        subtitle.innerHTML = data.subtitle;
        input.placeholder = data.placeholder;
        input.value = "";
        
        // Atualizar ícone
        icon.src = data.icon;
        icon.alt = data.alt;
        icon.classList.remove("instagram");

    if(type == "instagram"){
        icon.classList.add("instagram");
    }
    title.textContent = data.title;
    
        // Botão
    if (data.enabled){
        btnBuscar.innerText = "Buscar Vídeo";
        btnBuscar.disabled = false;
        devMessage.style.display = "none";
    }else{
        btnBuscar.innerText = "Em breve";
        btnBuscar.disabled = true;
        devMessage.style.display = "block";
     }
     
     animateChange();

    });
});

    function setLoading(isLoading){
        if (isLoading){
            btnBuscar.classList.add("loading");
            btnBuscar.innerText = "Buscando";
            btnBuscar.disabled = true;
        }else{
            btnBuscar.classList.remove("loading");
            btnBuscar.innerText = "Buscar Vídeo";
            btnBuscar.disabled = false;
        }
    }

    function BuscarInfoServidor(){
        resetBuscar();
        setLoading(true);
        buscarInfo();
        // simular

    }

    const inputUrl = document.getElementById("videoUrl");

    let ultimaUrl = "";


    inputUrl.addEventListener("input", () => {
        const urlAtual = inputUrl.value.trim();


        // só reseta se a URL 
        if (urlAtual && urlAtual !== ultimaUrl){
            ultimaUrl = urlAtual;

            // Reset visual
        

            resetBuscar();

            // Reset botão
            setLoading(false);

        }
    })