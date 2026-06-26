let dataArray = []; 
let isPaused = false;
let stepMode = false;
let resolveStep;
let speed = 300;
let stopRequested = false;

let comparisons = 0;
let swaps = 0;
let startTime = 0;
let searchComparisons = 0;
let isArraySorted = false;

const algoDetails = {
    bubble: {
        info: "Bubble Sort: Comparacao de elementos adjacentes. Repete ate ordenar.\nPior/Medio: O(n²) | Melhor: O(n)\nEspaco: O(1)",
        struct: "Array Linear",
        code: "para i de 0 ate tam-1\n  para j de 0 ate tam-i-1\n    se array[j] > array[j+1]\n      trocar(array[j], array[j+1])"
    },
    selection: {
        info: "Selection Sort: Encontra o menor elemento e coloca no inicio.\nPior/Medio/Melhor: O(n²)\nEspaco: O(1)",
        struct: "Array Linear",
        code: "para i de 0 ate tam-1\n  menor = i\n  para j de i+1 ate tam\n    se array[j] < array[menor] menor = j\n  trocar(array[i], array[menor])"
    },
    insertion: {
        info: "Insertion Sort: Insere cada elemento na posicao correta movendo os maiores para tras.\nPior/Medio: O(n²) | Melhor: O(n)\nEspaco: O(1)",
        struct: "Array Linear",
        code: "para i de 1 ate tam\n  chave = array[i]\n  j = i - 1\n  enquanto j >= 0 e array[j] > chave\n    array[j+1] = array[j]\n    j--\n  array[j+1] = chave"
    },
    merge: {
        info: "Merge Sort: Divisao e conquista. Divide ao meio e mescla de forma ordenada.\nTodos os casos: O(n log n)\nEspaco Auxiliar: O(n)",
        struct: "Arrays Auxiliares Dinamicos",
        code: "MergeSort(arr, esq, dir):\n  se esq < dir\n    meio = (esq+dir)/2\n    MergeSort(arr, esq, meio)\n    MergeSort(arr, meio+1, dir)\n    Merge(arr, esq, meio, dir)"
    },
    quick: {
        info: "Quick Sort: Particiona em volta de um pivo (menores a esquerda, maiores a direita).\nPior: O(n²) | Medio/Melhor: O(n log n)\nEspaco: O(log n)",
        struct: "Array com Particionamento por Pivo",
        code: "QuickSort(arr, baixo, alto):\n  se baixo < alto\n    p = Particao(arr, baixo, alto)\n    QuickSort(arr, baixo, p-1)\n    QuickSort(arr, p+1, alto)"
    },
    heap: {
        info: "Heap Sort: Cria uma arvore Heap Maxima no array. Traz o maior para a raiz e rearranja.\nTodos os casos: O(n log n)\nEspaco Auxiliar: O(1)",
        struct: "Heap Binario (Arvore em Array)",
        code: "HeapSort(arr):\n  ConstruirHeapMaximo(arr)\n  para i de tam-1 ate 1\n    trocar(arr[0], arr[i])\n    RefazerHeap(arr, 0, i)"
    },
    linearSearch: {
        info: "Busca Linear: Percorre o array elemento por elemento do inicio ao fim.\nPior Caso: O(n)\nMelhor Caso: O(1)\nNao exige pre-condicao de ordenacao.",
        struct: "Varredura Sequencial",
        code: "para i de 0 ate tam-1:\n  se array[i] contem chave:\n    retorna i\nretorna -1"
    },
    binarySearch: {
        info: "Busca Binaria: Divide o espaco de busca na metade a cada passo.\nPior Caso: O(log n) | Melhor Caso: O(1)\nExige estritamente que a lista esteja ordenada!",
        struct: "Divisao do Espaco de Estados",
        code: "enquanto inicio <= fim:\n  meio = (inicio + fim) / 2\n  se array[meio] == chave: retorna meio\n  se array[meio] < chave: inicio = meio + 1\n  senao: fim = meio - 1"
    }
};

document.getElementById('speed').addEventListener('input', (e) => {
    speed = parseInt(e.target.value);
});

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitControl() {
    if (stopRequested) throw new Error("RESET");
    if (stepMode) {
        return new Promise(resolve => { resolveStep = resolve; });
    }
    if (isPaused) {
        while (isPaused && !stepMode && !stopRequested) {
            await sleep(100);
        }
        if (stopRequested) throw new Error("RESET");
    }
    await sleep(speed);
}

function checkBinarySearchAvailability() {
    const btnBinary = document.getElementById('btn-search-binary');
    if (isArraySorted) {
        btnBinary.disabled = false;
        btnBinary.title = "Busca Binaria disponivel! O array esta devidamente ordenado.";
        btnBinary.innerHTML = "Busca Binaria";
    } else {
        btnBinary.disabled = true;
        btnBinary.title = "A lista precisa estar completamente ordenada para permitir a Busca Binaria!";
        btnBinary.innerHTML = "Busca Binaria (Bloqueada)";
    }
}

async function fetchData() {
    try {
        document.getElementById('narration').innerText = "> Consumindo dados da API jsonplaceholder...";
        const response = await fetch('https://jsonplaceholder.typicode.com/posts');
        const data = await response.json();
        
        dataArray = data.slice(0, 15).map(item => ({
            value: Math.floor((item.title.length * 1.5) + (item.id * 2)) % 90 + 10,
            text: item.title.substring(0, 12).toLowerCase()
        }));

        isArraySorted = false;
        checkBinarySearchAvailability();
        resetStats();
        renderChart();
        generateComparisonChart();
        document.getElementById('narration').innerText = "> Dataset carregado com sucesso! Pronto para ordenacao ou busca linear.";
    } catch (error) {
        document.getElementById('narration').innerText = "> Erro ao carregar dados da API.";
    }
}

function renderChart() {
    const container = document.getElementById('chart-container');
    container.innerHTML = '';
    dataArray.forEach((item, index) => {
        const bar = document.createElement('div');
        bar.classList.add('bar');
        bar.style.height = `${item.value * 2.5}px`; 
        bar.innerHTML = `${item.value}<br><span class="bar-text">${item.text}</span>`;
        bar.setAttribute('data-index', index);
        container.appendChild(bar);
    });
}

function updateStats() {
    document.getElementById('stat-comp').innerText = comparisons;
    document.getElementById('stat-swaps').innerText = swaps;
    document.getElementById('stat-time').innerText = Date.now() - startTime;
    document.getElementById('stat-search-comp').innerText = searchComparisons;
}

function resetStats() {
    comparisons = 0;
    swaps = 0;
    searchComparisons = 0;
    updateStats();
}

async function linearSearch(query) {
    if (!query) return;
    setupSearchUI('linearSearch');
    
    let bars = document.getElementsByClassName('bar');
    let foundIndexes = [];

    for (let i = 0; i < dataArray.length; i++) {
        bars[i].classList.add('comparing');
        searchComparisons++;
        updateStats();

        let currentValue = dataArray[i].value.toString();
        let currentText = dataArray[i].text;
        let isMatch = (currentValue === query || currentText.includes(query.toLowerCase()));

        document.getElementById('narration').innerText = `> Verificando indice ${i}: "${currentText}" (${currentValue})...`;
        await waitControl();

        if (isMatch) {
            bars[i].classList.remove('comparing');
            bars[i].classList.add('sorted');
            foundIndexes.push(i);
            document.getElementById('narration').innerText = `> Correspondencia encontrada no indice ${i}!`;
            await waitControl();
        } else {
            bars[i].classList.remove('comparing');
            bars[i].style.opacity = "0.3";
        }
    }

    if (foundIndexes.length > 0) {
        document.getElementById('narration').innerText = `> Busca Linear concluida. Encontrado em ${foundIndexes.length} elemento(s).`;
    } else {
        document.getElementById('narration').innerText = `> Elemento correspondente a "${query}" nao foi encontrado.`;
    }
}

async function binarySearch(query) {
    if (!query) return;
    if (!isArraySorted) {
        alert("Lista nao esta ordenada!");
        return;
    }
    setupSearchUI('binarySearch');

    let bars = document.getElementsByClassName('bar');
    let low = 0;
    let high = dataArray.length - 1;
    let foundIdx = -1;

    while (low <= high) {
        let mid = Math.floor((low + high) / 2);
        
        clearSearchVisuals();
        bars[low].classList.add('search-low');
        bars[high].classList.add('search-high');
        bars[mid].classList.add('comparing');

        searchComparisons++;
        updateStats();

        let midValue = dataArray[mid].value;
        let midText = dataArray[mid].text;
        
        document.getElementById('narration').innerText = `> Janela: [Indice ${low} ate ${high}]. Meio calculado no indice ${mid} (Valor: ${midValue})`;
        await waitControl();

        let isMatch = (midValue.toString() === query || midText.includes(query.toLowerCase()));

        if (isMatch) {
            foundIdx = mid;
            clearSearchVisuals();
            bars[mid].classList.add('sorted');
            document.getElementById('narration').innerText = `> Elemento localizado com sucesso no indice ${mid}!`;
            break;
        }

        let targetValue = parseInt(query);
        let goRight = isNaN(targetValue) ? (query.toLowerCase() > midText) : (targetValue > midValue);

        if (goRight) {
            document.getElementById('narration').innerText = `> O alvo e maior. Descartando intervalo da esquerda [${low} a ${mid}].`;
            for(let x = low; x <= mid; x++) bars[x].style.opacity = "0.15";
            low = mid + 1;
        } else {
            document.getElementById('narration').innerText = `> O alvo e menor. Descartando intervalo da direita [${mid} a ${high}].`;
            for(let x = mid; x <= high; x++) bars[x].style.opacity = "0.15";
            high = mid - 1;
        }
        await waitControl();
    }

    if (foundIdx !== -1) {
        document.getElementById('narration').innerText = `> Busca Binaria concluida. Elemento fixado no indice ${foundIdx}.`;
    } else {
        clearSearchVisuals();
        document.getElementById('narration').innerText = `> Elemento "${query}" nao pode ser encontrado nesta estrutura.`;
    }
}

function setupSearchUI(type) {
    document.getElementById('algo-info').innerText = algoDetails[type].info;
    document.getElementById('stat-struct').innerText = algoDetails[type].struct;
    document.getElementById('pseudocode').innerText = algoDetails[type].code;
    searchComparisons = 0;
    const bars = document.getElementsByClassName('bar');
    for (let bar of bars) {
        bar.style.opacity = "1";
        bar.className = 'bar';
    }
}

function clearSearchVisuals() {
    const bars = document.getElementsByClassName('bar');
    for (let bar of bars) {
        bar.classList.remove('comparing', 'search-low', 'search-high');
    }
}

function generateComparisonChart() {
    const samples = [10, 50, 100, 500];
    samples.forEach(n => {
        let linComps = Math.round(n / 2);
        let binComps = Math.round(Math.log2(n)) || 1;

        const barLinear = document.getElementById(`sim-l-${n}`);
        const barBinary = document.getElementById(`sim-b-${n}`);
        
        barLinear.style.width = `${Math.min(linComps * 0.7, 80)}%`;
        barBinary.style.width = `${Math.min(binComps * 0.7, 80)}%`;
        
        document.getElementById(`sim-txt-${n}`).innerText = ` L: ${linComps} | B: ${binComps}`;
    });
}

async function bubbleSort() {
    let len = dataArray.length;
    let bars = document.getElementsByClassName('bar');
    for (let i = 0; i < len; i++) {
        for (let j = 0; j < len - i - 1; j++) { 
            bars[j].classList.add('comparing');
            bars[j+1].classList.add('comparing');
            comparisons++;
            updateStats();
            await waitControl();

            if (dataArray[j].value > dataArray[j+1].value) {
                let temp = dataArray[j];
                dataArray[j] = dataArray[j+1];
                dataArray[j+1] = temp;
                swaps++;
                updateStats();
                renderChart();
                bars = document.getElementsByClassName('bar'); 
                bars[j].classList.add('swapping');
                bars[j+1].classList.add('swapping');
                await waitControl();
            }
            bars[j].classList.remove('comparing', 'swapping');
            bars[j+1].classList.remove('comparing', 'swapping');
        }
    }
}

async function selectionSort() {
    let len = dataArray.length;
    let bars = document.getElementsByClassName('bar');
    for (let i = 0; i < len; i++) {
        let minIdx = i;
        for (let j = i + 1; j < len; j++) {
            bars[j].classList.add('comparing');
            comparisons++; updateStats(); await waitControl();
            if (dataArray[j].value < dataArray[minIdx].value) minIdx = j;
            bars[j].classList.remove('comparing');
        }
        if (minIdx !== i) {
            let temp = dataArray[i]; dataArray[i] = dataArray[minIdx]; dataArray[minIdx] = temp;
            swaps++; updateStats(); renderChart();
            bars = document.getElementsByClassName('bar'); await waitControl();
        }
    }
}

async function insertionSort() {
    let len = dataArray.length;
    let bars = document.getElementsByClassName('bar');
    for (let i = 1; i < len; i++) {
        let key = dataArray[i];
        let j = i - 1;
        while (j >= 0 && dataArray[j].value > key.value) {
            comparisons++;
            dataArray[j + 1] = dataArray[j];
            swaps++; updateStats(); renderChart();
            bars = document.getElementsByClassName('bar');
            bars[j].classList.add('swapping');
            await waitControl();
            bars[j].classList.remove('swapping');
            j = j - 1;
        }
        dataArray[j + 1] = key;
        renderChart();
    }
}

async function quickSort(low = 0, high = dataArray.length - 1) {
    if (low < high) {
        let pivotIdx = await partition(low, high);
        await quickSort(low, pivotIdx - 1);
        await quickSort(pivotIdx + 1, high);
    }
}

async function partition(low, high) {
    let bars = document.getElementsByClassName('bar');
    let pivot = dataArray[high].value;
    let i = (low - 1);
    for (let j = low; j < high; j++) {
        comparisons++; updateStats();
        if (dataArray[j].value < pivot) {
            i++;
            let temp = dataArray[i]; dataArray[i] = dataArray[j]; dataArray[j] = temp;
            swaps++; updateStats(); renderChart();
            bars = document.getElementsByClassName('bar');
        }
    }
    let temp = dataArray[i + 1]; dataArray[i + 1] = dataArray[high]; dataArray[high] = temp;
    swaps++; updateStats(); renderChart(); await waitControl();
    return i + 1;
}

async function mergeSort(l = 0, r = dataArray.length - 1) {
    if (l >= r) return;
    let m = Math.floor(l + (r - l) / 2);
    await mergeSort(l, m);
    await mergeSort(m + 1, r);
    await merge(l, m, r);
}

async function merge(l, m, r) {
    let n1 = m - l + 1; let n2 = r - m;
    let L = new Array(n1); let R = new Array(n2);
    for (let i = 0; i < n1; i++) L[i] = dataArray[l + i];
    for (let j = 0; j < n2; j++) R[j] = dataArray[m + 1 + j];
    let i = 0, j = 0, k = l;
    while (i < n1 && j < n2) {
        comparisons++; updateStats(); await waitControl();
        if (L[i].value <= R[j].value) { dataArray[k] = L[i]; i++; } 
        else { dataArray[k] = R[j]; j++; }
        swaps++; updateStats(); renderChart(); k++;
    }
    while (i < n1) { dataArray[k] = L[i]; i++; k++; swaps++; renderChart(); await waitControl(); }
    while (j < n2) { dataArray[k] = R[j]; j++; k++; swaps++; renderChart(); await waitControl(); }
}

async function heapSort() {
    let N = dataArray.length;
    for (let i = Math.floor(N / 2) - 1; i >= 0; i--) await heapify(N, i);
    for (let i = N - 1; i > 0; i--) {
        let temp = dataArray[0]; dataArray[0] = dataArray[i]; dataArray[i] = temp;
        swaps++; updateStats(); renderChart(); await waitControl();
        await heapify(i, 0);
    }
}

async function heapify(N, i) {
    let largest = i; let l = 2 * i + 1; let r = 2 * i + 2;
    comparisons++; updateStats();
    if (l < N && dataArray[l].value > dataArray[largest].value) largest = l;
    if (r < N && dataArray[r].value > dataArray[largest].value) largest = r;
    if (largest !== i) {
        let swap = dataArray[i]; dataArray[i] = dataArray[largest]; dataArray[largest] = swap;
        swaps++; updateStats(); renderChart(); await waitControl();
        await heapify(N, largest);
    }
}

document.getElementById('btn-search-linear').addEventListener('click', () => {
    const q = document.getElementById('search-input').value;
    linearSearch(q);
});

document.getElementById('btn-search-binary').addEventListener('click', () => {
    const q = document.getElementById('search-input').value;
    binarySearch(q);
});

async function rodar_algoritmos_main() {
    if (dataArray.length === 0) {
        alert("Carregue os dados da API primeiro!");
        return;
    }
    isPaused = false; stepMode = false; stopRequested = false;
    startTime = Date.now();
    
    const algo = document.getElementById('select-algo').value;
    document.getElementById('narration').innerText = `> Iniciando ${algo.toUpperCase()}...`;
    
    try {
        if (algo === 'bubble') await bubbleSort();
        else if (algo === 'selection') await selectionSort();
        else if (algo === 'insertion') await insertionSort();
        else if (algo === 'quick') await quickSort();
        else if (algo === 'merge') await mergeSort();
        else if (algo === 'heap') await heapSort();
        
        isArraySorted = true; 
        checkBinarySearchAvailability();
        
        document.getElementById('narration').innerText = `> Ordenacao concluida com sucesso! Busca Binaria Desbloqueada.`;
        const bars = document.getElementsByClassName('bar');
        for(let bar of bars) bar.classList.add('sorted');
    } catch (e) {
        if (e.message === "RESET") {
            document.getElementById('narration').innerText = `> Execucao interrompida e resetada.`;
        }
    }
}

document.getElementById('btn-start').addEventListener('click', rodar_algoritmos_main);

document.getElementById('btn-pause').addEventListener('click', () => {
    isPaused = !isPaused;
    document.getElementById('btn-pause').innerText = isPaused ? "Retomar" : "Pausar";
});

document.getElementById('btn-step').addEventListener('click', () => {
    stepMode = true;
    if (resolveStep) resolveStep();
});

document.getElementById('btn-reset').addEventListener('click', () => {
    stopRequested = true; isPaused = false; stepMode = false;
    isArraySorted = false;
    checkBinarySearchAvailability();
    resetStats();
    renderChart();
});

document.getElementById('select-algo').dispatchEvent(new Event('change'));
fetchData();