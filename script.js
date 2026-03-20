// Variables globales
let priceChart = null;
let priceUpdateInterval = null;
let timerInterval = null;
let autoSaveInterval = null;
let timeUntilUpdate = 30;

// ==================== INITIALISATION ====================
document.addEventListener('DOMContentLoaded', () => {
    initializeGame();
});

function initializeGame() {
    loadGameState();
    renderCryptoList();
    setupEventListeners();
    initializeChart();
    updateUI();
    startPriceUpdateTimer();
    updateVersionDisplay();
    
    // Sauvegarde automatique toutes les 30 secondes
    autoSaveInterval = setInterval(() => {
        saveGameState();
    }, 30000);
}

// ==================== STOCKAGE LOCAL ====================
function saveGameState() {
    // Sauvegarder les états des cryptos
    const cryptoStates = {};
    Object.keys(cryptoData).forEach(key => {
        const crypto = cryptoData[key];
        cryptoStates[key] = {
            currentPrice: crypto.currentPrice,
            changePercent: crypto.changePercent,
            priceHistory: crypto.priceHistory.slice(), // Copie du tableau
            buyMarkers: crypto.buyMarkers.slice(), // Sauvegarder les marqueurs d'achat
            sellMarkers: crypto.sellMarkers.slice() // Sauvegarder les marqueurs de vente
        };
    });

    localStorage.setItem('cryptoGameState', JSON.stringify({
        usdBalance: gameState.usdBalance,
        holdings: gameState.holdings,
        averageBuyPrice: gameState.averageBuyPrice,
        selectedCrypto: gameState.selectedCrypto,
        cryptoStates: cryptoStates,
        version: gameState.version
    }));
}

function loadGameState() {
    const saved = localStorage.getItem('cryptoGameState');
    if (saved) {
        const state = JSON.parse(saved);
        gameState.usdBalance = state.usdBalance !== undefined ? state.usdBalance : 10000;
        gameState.holdings = state.holdings || {
            bitcoin: 0,
            ethereum: 0,
            cardano: 0,
            solana: 0,
            polkadot: 0,
            ripple: 0,
            dogecoin: 0
        };
        gameState.averageBuyPrice = state.averageBuyPrice || {
            bitcoin: 0,
            ethereum: 0,
            cardano: 0,
            solana: 0,
            polkadot: 0,
            ripple: 0,
            dogecoin: 0
        };
        gameState.selectedCrypto = state.selectedCrypto || 'bitcoin';
        gameState.version = state.version || '1.0.0';
        
        // Restaurer les états des cryptos
        if (state.cryptoStates) {
            Object.keys(state.cryptoStates).forEach(key => {
                if (cryptoData[key]) {
                    const savedState = state.cryptoStates[key];
                    cryptoData[key].currentPrice = savedState.currentPrice;
                    cryptoData[key].changePercent = savedState.changePercent;
                    cryptoData[key].priceHistory = savedState.priceHistory && savedState.priceHistory.length > 0 ? 
                        savedState.priceHistory : cryptoData[key].priceHistory;
                    // Restaurer les marqueurs d'achat et vente
                    cryptoData[key].buyMarkers = savedState.buyMarkers || [];
                    cryptoData[key].sellMarkers = savedState.sellMarkers || [];
                }
            });
        }
    }
}

// ==================== VERSION MANAGEMENT ====================
function incrementVersion() {
    const parts = gameState.version.split('.').map(Number);
    parts[2]++; // Incrémenter le patch
    
    // Si le patch atteint 10, passer au minor et réinitialiser le patch
    if (parts[2] >= 10) {
        parts[1]++;
        parts[2] = 0;
    }
    
    gameState.version = parts.join('.');
    updateVersionDisplay();
    saveGameState();
}

function updateVersionDisplay() {
    const versionDisplay = document.getElementById('versionDisplay');
    if (versionDisplay) {
        versionDisplay.textContent = `v${gameState.version}`;
    }
}

// ==================== INTERFACE ====================
function renderCryptoList() {
    const cryptoList = document.getElementById('cryptoList');
    cryptoList.innerHTML = '';

    Object.keys(cryptoData).forEach(key => {
        const crypto = cryptoData[key];
        const div = document.createElement('div');
        div.className = 'crypto-item' + (crypto.id === gameState.selectedCrypto ? ' active' : '');
        
        const changeClass = crypto.changePercent >= 0 ? 'price-positive' : 'price-negative';
        const changeSign = crypto.changePercent >= 0 ? '+' : '';
        
        div.innerHTML = `
            <div class="crypto-item-left">
                <div class="crypto-item-name">${crypto.icon} ${crypto.symbol}</div>
                <div class="crypto-item-symbol">${crypto.name}</div>
            </div>
            <div class="crypto-item-price ${changeClass}">
                $${crypto.currentPrice.toFixed(2)}<br>
                <span style="font-size: 0.8rem; margin-top: 3px; display: block;">${changeSign}${crypto.changePercent.toFixed(1)}%</span>
            </div>
        `;
        
        div.addEventListener('click', () => selectCrypto(key));
        cryptoList.appendChild(div);
    });
}

function selectCrypto(cryptoKey) {
    gameState.selectedCrypto = cryptoKey;
    renderCryptoList();
    updateUI();
    updateChart();
    saveGameState();
}

function setupEventListeners() {
    document.getElementById('buyBtn').addEventListener('click', buyCrypto);
    document.getElementById('sellBtn').addEventListener('click', sellCrypto);
    document.getElementById('buyMaxBtn').addEventListener('click', setMaxBuy);
    document.getElementById('sellMaxBtn').addEventListener('click', setMaxSell);
    
    document.getElementById('buyAmount').addEventListener('input', updateBuyInfo);
    document.getElementById('sellAmount').addEventListener('input', updateSellInfo);
}

// ==================== TRADING ====================
function buyCrypto() {
    const buyAmount = parseFloat(document.getElementById('buyAmount').value);
    const crypto = cryptoData[gameState.selectedCrypto];
    
    if (!buyAmount || buyAmount <= 0) {
        showToast('Veuillez entrer un montant valide', 'error');
        return;
    }
    
    if (buyAmount > gameState.usdBalance) {
        showToast('Solde insuffisant!', 'error');
        return;
    }
    
    const quantity = buyAmount / crypto.currentPrice;
    const previousQuantity = gameState.holdings[gameState.selectedCrypto];
    
    // Mettre à jour le prix moyen d'achat
    const newAveragePrice = (previousQuantity * gameState.averageBuyPrice[gameState.selectedCrypto] + buyAmount) / (previousQuantity + quantity);
    gameState.averageBuyPrice[gameState.selectedCrypto] = newAveragePrice;
    
    gameState.usdBalance -= buyAmount;
    gameState.holdings[gameState.selectedCrypto] += quantity;
    
    // Enregistrer l'achat au dernier point du graphique
    crypto.buyMarkers.push(59);
    
    document.getElementById('buyAmount').value = '';
    updateUI();
    updateBuyInfo();
    updateSellInfo();
    updateChart();
    incrementVersion();
    saveGameState();
    showToast(`Achat réussi: ${quantity.toFixed(8)} ${crypto.symbol}`, 'success');
}

function sellCrypto() {
    const sellAmount = parseFloat(document.getElementById('sellAmount').value);
    const crypto = cryptoData[gameState.selectedCrypto];
    const holding = gameState.holdings[gameState.selectedCrypto];
    
    if (!sellAmount || sellAmount <= 0) {
        showToast('Veuillez entrer une quantité valide', 'error');
        return;
    }
    
    if (sellAmount > holding) {
        showToast('Quantité insuffisante!', 'error');
        return;
    }
    
    const saleAmount = sellAmount * crypto.currentPrice;
    
    gameState.holdings[gameState.selectedCrypto] -= sellAmount;
    gameState.usdBalance += saleAmount;
    
    // Si on vend tout, réinitialiser le prix d'achat moyen
    if (gameState.holdings[gameState.selectedCrypto] <= 0) {
        gameState.averageBuyPrice[gameState.selectedCrypto] = 0;
        gameState.holdings[gameState.selectedCrypto] = 0;
    }
    
    // Enregistrer la vente au dernier point du graphique
    crypto.sellMarkers.push(59);
    
    document.getElementById('sellAmount').value = '';
    updateUI();
    updateBuyInfo();
    updateSellInfo();
    updateChart();
    incrementVersion();
    saveGameState();
    showToast(`Vente réussie: ${saleAmount.toFixed(2)} USD`, 'success');
}

function updateBuyInfo() {
    const buyAmount = parseFloat(document.getElementById('buyAmount').value) || 0;
    const crypto = cryptoData[gameState.selectedCrypto];
    const quantity = buyAmount / crypto.currentPrice;
    
    const info = document.getElementById('buyInfo');
    if (buyAmount > 0) {
        info.textContent = `Vous obtenez: ${quantity.toFixed(8)} ${crypto.symbol}`;
    } else {
        info.textContent = '';
    }
}

function updateSellInfo() {
    const sellAmount = parseFloat(document.getElementById('sellAmount').value) || 0;
    const crypto = cryptoData[gameState.selectedCrypto];
    const saleAmount = sellAmount * crypto.currentPrice;
    
    const info = document.getElementById('sellInfo');
    if (sellAmount > 0) {
        const averageBuyPrice = gameState.averageBuyPrice[gameState.selectedCrypto];
        
        if (averageBuyPrice > 0) {
            // Calculer le gain/perte basé sur le prix d'achat moyen
            const costAtAverageBuy = sellAmount * averageBuyPrice;
            const profitLoss = saleAmount - costAtAverageBuy;
            const profitLossPercent = (profitLoss / costAtAverageBuy) * 100;
            
            const color = profitLoss >= 0 ? '#00d77d' : '#ff4757';
            const sign = profitLoss >= 0 ? '+' : '';
            
            info.innerHTML = `
                <div style="color: #a8b3d1;">Vous recevrez: <strong style="color: #0099ff;">$${saleAmount.toFixed(2)}</strong></div>
                <div style="color: #a8b3d1; margin-top: 5px;">Gain/Perte: <strong style="color: ${color};">${sign}$${profitLoss.toFixed(2)} (${sign}${profitLossPercent.toFixed(1)}%)</strong></div>
            `;
        } else {
            info.innerHTML = `
                <div style="color: #a8b3d1;">Vous recevrez: <strong style="color: #0099ff;">$${saleAmount.toFixed(2)}</strong></div>
            `;
        }
    } else {
        info.textContent = '';
    }
}

function setMaxBuy() {
    const maxAmount = gameState.usdBalance;
    document.getElementById('buyAmount').value = Math.floor(maxAmount);
    updateBuyInfo();
}

function setMaxSell() {
    const crypto = cryptoData[gameState.selectedCrypto];
    const holding = gameState.holdings[gameState.selectedCrypto];
    
    document.getElementById('sellAmount').value = Math.floor(holding * 100000000) / 100000000;
    updateSellInfo();
}

// ==================== PRIX & GRAPHIQUES ====================
function createMarkerData(priceHistory, markerIndices) {
    const data = new Array(priceHistory.length).fill(null);
    markerIndices.forEach(index => {
        if (index >= 0 && index < priceHistory.length) {
            data[index] = priceHistory[index];
        }
    });
    return data;
}

function initializeChart() {
    const ctx = document.getElementById('priceChart').getContext('2d');
    const crypto = cryptoData[gameState.selectedCrypto];
    
    // Créer les datasets des marqueurs
    const buyMarkerData = createMarkerData(crypto.priceHistory, crypto.buyMarkers);
    const sellMarkerData = createMarkerData(crypto.priceHistory, crypto.sellMarkers);
    
    priceChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: generateTimeLabels(),
            datasets: [
                {
                    label: `Historique de prix - ${crypto.name}`,
                    data: crypto.priceHistory,
                    borderColor: '#0099ff',
                    backgroundColor: 'rgba(0, 153, 255, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 0,
                    pointHoverRadius: 4,
                    pointBackgroundColor: '#0099ff'
                },
                {
                    label: 'Achat',
                    data: buyMarkerData,
                    borderColor: 'rgba(0, 215, 125, 0)',
                    backgroundColor: 'rgba(0, 215, 125, 0)',
                    pointRadius: 8,
                    pointBackgroundColor: '#00d77d',
                    pointBorderColor: '#00d77d',
                    pointBorderWidth: 2,
                    showLine: false,
                    fill: false
                },
                {
                    label: 'Vente',
                    data: sellMarkerData,
                    borderColor: 'rgba(255, 71, 87, 0)',
                    backgroundColor: 'rgba(255, 71, 87, 0)',
                    pointRadius: 8,
                    pointBackgroundColor: '#ff4757',
                    pointBorderColor: '#ff4757',
                    pointBorderWidth: 2,
                    showLine: false,
                    fill: false
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: '#a8b3d1',
                        font: { size: 12 }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    grid: {
                        color: 'rgba(58, 69, 96, 0.3)',
                    },
                    ticks: {
                        color: '#a8b3d1',
                        callback: function(value) {
                            return '$' + value.toFixed(2);
                        }
                    }
                },
                x: {
                    grid: {
                        color: 'rgba(58, 69, 96, 0.3)',
                    },
                    ticks: {
                        color: '#a8b3d1'
                    }
                }
            }
        }
    });
}

function updateChart() {
    const crypto = cryptoData[gameState.selectedCrypto];
    
    priceChart.data.labels = generateTimeLabels();
    priceChart.data.datasets[0].data = crypto.priceHistory;
    priceChart.data.datasets[0].label = `Historique de prix - ${crypto.name}`;
    
    // Mettre à jour les marqueurs d'achat et vente
    priceChart.data.datasets[1].data = createMarkerData(crypto.priceHistory, crypto.buyMarkers);
    priceChart.data.datasets[2].data = createMarkerData(crypto.priceHistory, crypto.sellMarkers);
    
    priceChart.update('none');
    updateTrendIndicator();
}

function updatePrices() {
    Object.keys(cryptoData).forEach(key => {
        const crypto = cryptoData[key];
        const volatility = 0.02 + Math.random() * 0.03;
        const change = (Math.random() - 0.5) * 2 * volatility;
        
        crypto.currentPrice *= (1 + change);
        crypto.priceHistory.shift();
        crypto.priceHistory.push(crypto.currentPrice);
        
        // Réajuster les indices des marqueurs après le shift
        crypto.buyMarkers = crypto.buyMarkers.map(idx => idx - 1).filter(idx => idx >= 0);
        crypto.sellMarkers = crypto.sellMarkers.map(idx => idx - 1).filter(idx => idx >= 0);
        
        crypto.changePercent += change * 100;
        if (crypto.changePercent > 50) crypto.changePercent = 50;
        if (crypto.changePercent < -50) crypto.changePercent = -50;
    });
    
    renderCryptoList();
    updateChart();
    updateUI();
    saveGameState();
    timeUntilUpdate = 30;
}

function generateTimeLabels() {
    const labels = [];
    for (let i = 0; i < 60; i++) {
        const timeAgo = 60 - i;
        labels.push(`-${timeAgo}m`);
    }
    return labels;
}

function calculateTrendProbability() {
    const crypto = cryptoData[gameState.selectedCrypto];
    const history = crypto.priceHistory;
    
    if (history.length < 20) return 50; // Pas assez de données
    
    // Calculer la moyenne des 10 derniers points
    const recent = history.slice(-10).reduce((sum, price) => sum + price, 0) / 10;
    
    // Calculer la moyenne des 10 points précédents
    const previous = history.slice(-20, -10).reduce((sum, price) => sum + price, 0) / 10;
    
    // Calculer la tendance (pente)
    const change = (recent - previous) / previous * 100;
    
    // Convertir la tendance en probabilité de hausse (0-100)
    // Max change ~2% donc on utilise ça comme référence
    let probability = 50 + (change / 2) * 25; // Range: 0-100
    probability = Math.max(0, Math.min(100, probability));
    
    return probability;
}

function updateTrendIndicator() {
    const probability = calculateTrendProbability();
    
    const dot = document.getElementById('indicatorDot');
    const text = document.getElementById('indicatorText');
    
    // Nettoyer les classes
    dot.className = 'indicator-dot';
    text.className = 'indicator-text';
    
    if (probability > 80) {
        // Bullish - Vert
        dot.classList.add('bullish');
        text.classList.add('bullish');
        text.textContent = `📈 Hausse (${probability.toFixed(0)}%)`;
    } else if (probability < 20) {
        // Bearish - Rouge
        dot.classList.add('bearish');
        text.classList.add('bearish');
        text.textContent = `📉 Baisse (${(100 - probability).toFixed(0)}%)`;
    } else {
        // Neutre - Gris
        dot.classList.add('neutral');
        text.classList.add('neutral');
        text.textContent = `➡️ Neutre (${probability.toFixed(0)}%)`;
    }
}

// ==================== TIMER ====================
function startPriceUpdateTimer() {
    updateTimer();
    
    timerInterval = setInterval(() => {
        timeUntilUpdate--;
        updateTimer();
        
        if (timeUntilUpdate <= 0) {
            updatePrices();
        }
    }, 1000);
}

function updateTimer() {
    document.getElementById('priceTimer').textContent = `Mise à jour dans: ${timeUntilUpdate}s`;
}

// ==================== UI UPDATE ====================
function updateUI() {
    updateBalances();
    updateSelectedCryptoInfo();
    updateHoldings();
    updateBuyInfo();
    updateSellInfo();
    updateTrendIndicator();
}

function updateBalances() {
    const crypto = cryptoData[gameState.selectedCrypto];
    document.getElementById('usdBalance').textContent = `$${gameState.usdBalance.toFixed(2)}`;
    
    let portfolioValue = gameState.usdBalance;
    Object.keys(cryptoData).forEach(key => {
        portfolioValue += gameState.holdings[key] * cryptoData[key].currentPrice;
    });
    
    document.getElementById('portfolioValue').textContent = `$${portfolioValue.toFixed(2)}`;
}

function updateSelectedCryptoInfo() {
    const crypto = cryptoData[gameState.selectedCrypto];
    
    document.getElementById('selectedCryptoName').textContent = crypto.name;
    document.getElementById('currentPrice').textContent = `$${crypto.currentPrice.toFixed(2)}`;
    
    const changeElement = document.getElementById('priceChange24h');
    const changeSign = crypto.changePercent >= 0 ? '+' : '';
    changeElement.textContent = `${changeSign}${crypto.changePercent.toFixed(1)}%`;
    
    changeElement.className = 'price-change24h ' + (crypto.changePercent >= 0 ? 'positive' : 'negative');
    
    const holding = gameState.holdings[gameState.selectedCrypto];
    if (holding > 0) {
        document.getElementById('buyInfo').innerHTML = `<span style="color: #a8b3d1;">Vous possédez: <strong style="color: #00d97d;">${holding.toFixed(8)} ${crypto.symbol}</strong></span>`;
    }
}

function updateHoldings() {
    const holdingsList = document.getElementById('holdingsList');
    holdingsList.innerHTML = '';
    
    let hasHoldings = false;
    
    Object.keys(cryptoData).forEach(key => {
        const crypto = cryptoData[key];
        const quantity = gameState.holdings[key];
        
        if (quantity > 0) {
            hasHoldings = true;
            const value = quantity * crypto.currentPrice;
            
            const card = document.createElement('div');
            card.className = 'holding-card';
            card.innerHTML = `
                <div class="holding-card-header">
                    <div>
                        <div class="holding-card-name">${crypto.icon} ${crypto.symbol}</div>
                        <div class="holding-card-symbol">${crypto.name}</div>
                    </div>
                </div>
                <div class="holding-card-row">
                    <span class="holding-label">Quantité:</span>
                    <span class="holding-value">${quantity.toFixed(8)}</span>
                </div>
                <div class="holding-card-row">
                    <span class="holding-label">Prix unitaire:</span>
                    <span class="holding-value">$${crypto.currentPrice.toFixed(2)}</span>
                </div>
                <div class="holding-card-row">
                    <span class="holding-label">Valeur totale:</span>
                    <span class="holding-value" style="color: #00d97d;">$${value.toFixed(2)}</span>
                </div>
            `;
            holdingsList.appendChild(card);
        }
    });
    
    if (!hasHoldings) {
        holdingsList.innerHTML = '<div class="no-holdings">Aucun holding actuellement. Commencez à trader!</div>';
    }
}

// ==================== NOTIFICATIONS ====================
function showToast(message, type = 'error') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ==================== NETTOYAGE ====================
window.addEventListener('beforeunload', () => {
    saveGameState();
    if (timerInterval) clearInterval(timerInterval);
    if (autoSaveInterval) clearInterval(autoSaveInterval);
});
