// Données des cryptos
const cryptoData = {
    bitcoin: {
        id: 'bitcoin',
        name: 'Bitcoin',
        symbol: 'BTC',
        icon: '₿',
        currentPrice: 45000,
        initialPrice: 45000,
        changePercent: 5.2,
        priceHistory: [],
        buyMarkers: [],
        sellMarkers: []
    },
    ethereum: {
        id: 'ethereum',
        name: 'Ethereum',
        symbol: 'ETH',
        icon: 'Ξ',
        currentPrice: 2500,
        initialPrice: 2500,
        changePercent: 3.8,
        priceHistory: [],
        buyMarkers: [],
        sellMarkers: []
    },
    cardano: {
        id: 'cardano',
        name: 'Cardano',
        symbol: 'ADA',
        icon: '◆',
        currentPrice: 0.85,
        initialPrice: 0.85,
        changePercent: 2.1,
        priceHistory: [],
        buyMarkers: [],
        sellMarkers: []
    },
    solana: {
        id: 'solana',
        name: 'Solana',
        symbol: 'SOL',
        icon: '◉',
        currentPrice: 150,
        initialPrice: 150,
        changePercent: 6.5,
        priceHistory: [],
        buyMarkers: [],
        sellMarkers: []
    },
    polkadot: {
        id: 'polkadot',
        name: 'Polkadot',
        symbol: 'DOT',
        icon: '●',
        currentPrice: 22.50,
        initialPrice: 22.50,
        changePercent: 1.9,
        priceHistory: [],
        buyMarkers: [],
        sellMarkers: []
    },
    ripple: {
        id: 'ripple',
        name: 'Ripple',
        symbol: 'XRP',
        icon: '✕',
        currentPrice: 2.15,
        initialPrice: 2.15,
        changePercent: 4.3,
        priceHistory: [],
        buyMarkers: [],
        sellMarkers: []
    },
    dogecoin: {
        id: 'dogecoin',
        name: 'Dogecoin',
        symbol: 'DOGE',
        icon: '🐕',
        currentPrice: 0.28,
        initialPrice: 0.28,
        changePercent: 8.7,
        priceHistory: [],
        buyMarkers: [],
        sellMarkers: []
    }
};

// État du jeu
const gameState = {
    usdBalance: 10000,
    holdings: {
        bitcoin: 0,
        ethereum: 0,
        cardano: 0,
        solana: 0,
        polkadot: 0,
        ripple: 0,
        dogecoin: 0
    },
    // Prix moyen d'achat pour chaque crypto
    averageBuyPrice: {
        bitcoin: 0,
        ethereum: 0,
        cardano: 0,
        solana: 0,
        polkadot: 0,
        ripple: 0,
        dogecoin: 0
    },
    selectedCrypto: 'bitcoin',
    // Sauvegarde des états des cryptos
    cryptoStates: {},
    // Version du jeu
    version: '1.0.0'
};

// Initialiser l'historique de prix
Object.keys(cryptoData).forEach(key => {
    const crypto = cryptoData[key];
    for (let i = 0; i < 60; i++) {
        crypto.priceHistory.push(crypto.currentPrice + (Math.random() - 0.5) * crypto.currentPrice * 0.1);
    }
});
