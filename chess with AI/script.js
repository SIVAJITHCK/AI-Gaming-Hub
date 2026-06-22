const board = document.querySelector(".board");

let pieces = [
    ["♜","♞","♝","♛","♚","♝","♞","♜"],
    ["♟","♟","♟","♟","♟","♟","♟","♟"],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["","","","","","","",""],
    ["♙","♙","♙","♙","♙","♙","♙","♙"],
    ["♖","♘","♗","♕","♔","♗","♘","♖"]
];

let selectedSquare = null;
let selectedRow = null;
let selectedCol = null;
let currentPlayer = "white";
let whiteKingMoved = false;
let blackKingMoved = false;
let whiteLeftRookMoved = false;
let whiteRightRookMoved = false;
let blackLeftRookMoved = false;
let blackRightRookMoved = false;
let moveHistory = [];
let moveCount = 1;
let gameMode = "ai";
let aiTimeoutId = null;
let gameOver = false;
let whiteCapturedPieces = [];
let blackCapturedPieces = [];
let whiteTime = 600;
let blackTime = 600;
let gameResult = "";
let totalMoves = 0;
let totalCaptures = 0;
let totalChecks = 0;
let moveNumber = 1;
let notationHistory = [];

const moveSound = new Audio("sounds/move.mp3");
const captureSound = new Audio("sounds/capture.mp3");
const checkSound = new Audio("sounds/check.mp3");
const backgroundMusic = new Audio("sounds/background.mp3");
backgroundMusic.loop = true;
backgroundMusic.volume = 0.3;

function stopActionSounds() {
    [moveSound, captureSound, checkSound].forEach(audio => {
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
    });
}

function playSound(audio) {
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.play().catch(() => {});
}

function playActionSound(action) {
    stopActionSounds();
    switch (action) {
        case "move":
            playSound(moveSound);
            break;
        case "capture":
            playSound(captureSound);
            break;
        case "check":
            playSound(checkSound);
            break;
        case "gameOver":
            playSound(checkSound);
            break;
    }
}

function toggleBackgroundMusic() {
    const button = document.getElementById("musicToggleButton");
    if (!button) return;
    if (backgroundMusic.paused) {
        backgroundMusic.play().catch(() => {});
        button.textContent = "🎵 Mute Music";
        try { localStorage.setItem('chess_sound','1'); } catch (e) {}
    } else {
        backgroundMusic.pause();
        button.textContent = "🔇 Unmute Music";
        try { localStorage.setItem('chess_sound','0'); } catch (e) {}
    }
}


const whitePieces = ["♙","♖","♘","♗","♕","♔"];
const blackPieces = ["♟","♜","♞","♝","♛","♚"];

function isWhite(piece) {
    return whitePieces.includes(piece);
}

function isBlack(piece) {
    return blackPieces.includes(piece);
}

function isSameColor(pieceA, pieceB) {
    return pieceA && pieceB && ((isWhite(pieceA) && isWhite(pieceB)) || (isBlack(pieceA) && isBlack(pieceB)));
}

function isOpponent(pieceA, pieceB) {
    return pieceA && pieceB && ((isWhite(pieceA) && isBlack(pieceB)) || (isBlack(pieceA) && isWhite(pieceB)));
}

function isPathClear(fromRow, fromCol, toRow, toCol) {
    const rowStep = Math.sign(toRow - fromRow);
    const colStep = Math.sign(toCol - fromCol);
    let row = fromRow + rowStep;
    let col = fromCol + colStep;

    while (row !== toRow || col !== toCol) {
        if (pieces[row][col] !== "") {
            return false;
        }
        row += rowStep;
        col += colStep;
    }
    return true;
}

function canMovePiece(piece, fromRow, fromCol, toRow, toCol) {
    if (!piece) return false;
    if (fromRow === toRow && fromCol === toCol) return false;

    const targetPiece = pieces[toRow][toCol];
    if (isSameColor(piece, targetPiece)) return false;

    const dRow = toRow - fromRow;
    const dCol = toCol - fromCol;
    const absRow = Math.abs(dRow);
    const absCol = Math.abs(dCol);

    switch (piece) {
        case "♙":
            if (dCol === 0 && dRow === -1 && targetPiece === "") return true;
            if (dCol === 0 && dRow === -2 && fromRow === 6 && targetPiece === "" && pieces[fromRow - 1][fromCol] === "") return true;
            if (absCol === 1 && dRow === -1 && isOpponent(piece, targetPiece)) return true;
            return false;
        case "♟":
            if (dCol === 0 && dRow === 1 && targetPiece === "") return true;
            if (dCol === 0 && dRow === 2 && fromRow === 1 && targetPiece === "" && pieces[fromRow + 1][fromCol] === "") return true;
            if (absCol === 1 && dRow === 1 && isOpponent(piece, targetPiece)) return true;
            return false;
        case "♖":
        case "♜":
            if ((dRow === 0 && dCol !== 0) || (dCol === 0 && dRow !== 0)) return isPathClear(fromRow, fromCol, toRow, toCol);
            return false;
        case "♗":
        case "♝":
            if (absRow === absCol && absRow > 0) return isPathClear(fromRow, fromCol, toRow, toCol);
            return false;
        case "♕":
        case "♛":
            if ((dRow === 0 && dCol !== 0) || (dCol === 0 && dRow !== 0) || (absRow === absCol && absRow > 0)) return isPathClear(fromRow, fromCol, toRow, toCol);
            return false;
        case "♘":
        case "♞":
            return (absRow === 2 && absCol === 1) || (absRow === 1 && absCol === 2);
        case "♔":
            if (absRow <= 1 && absCol <= 1) return true;
            if (fromRow === 7 && fromCol === 4 && toRow === 7 && toCol === 6 && !whiteKingMoved && !whiteRightRookMoved && pieces[7][5] === "" && pieces[7][6] === "") return true;
            if (fromRow === 7 && fromCol === 4 && toRow === 7 && toCol === 2 && !whiteKingMoved && !whiteLeftRookMoved && pieces[7][1] === "" && pieces[7][2] === "" && pieces[7][3] === "") return true;
            return false;
        case "♚":
            if (absRow <= 1 && absCol <= 1) return true;
            if (fromRow === 0 && fromCol === 4 && toRow === 0 && toCol === 6 && !blackKingMoved && !blackRightRookMoved && pieces[0][5] === "" && pieces[0][6] === "") return true;
            if (fromRow === 0 && fromCol === 4 && toRow === 0 && toCol === 2 && !blackKingMoved && !blackLeftRookMoved && pieces[0][1] === "" && pieces[0][2] === "" && pieces[0][3] === "") return true;
            return false;
        default:
            return false;
    }
}

function updateSquare(row, col) {
    const square = board.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (square) square.innerHTML = pieces[row][col];
}

function clearSelection() {
    if (selectedSquare) selectedSquare.style.border = "";
    selectedSquare = null;
    selectedRow = null;
    selectedCol = null;
}

function switchTurn() {
    currentPlayer = currentPlayer === "white" ? "black" : "white";
    document.getElementById("turn").textContent = currentPlayer === "white" ? "Turn: White" : "Turn: Black";
}

function promotePawn(row, col) {
    const piece = pieces[row][col];
    if (piece === "♙" && row === 0) pieces[row][col] = "♕";
    if (piece === "♟" && row === 7) pieces[row][col] = "♛";
    updateSquare(row, col);
}

function serializeGameState() {
    return {
        pieces: JSON.parse(JSON.stringify(pieces)),
        currentPlayer,
        whiteTime,
        blackTime,
        whiteCapturedPieces: [...whiteCapturedPieces],
        blackCapturedPieces: [...blackCapturedPieces],
        totalMoves,
        totalCaptures,
        totalChecks,
        moveCount,
        moveNumber,
        notationHistory: [...notationHistory],
        moveHistory: JSON.parse(JSON.stringify(moveHistory)),
        whiteKingMoved,
        blackKingMoved,
        whiteLeftRookMoved,
        whiteRightRookMoved,
        blackLeftRookMoved,
        blackRightRookMoved,
        gameMode,
        gameOver,
        gameResult
    };
}

function restoreGameState(state) {
    pieces = JSON.parse(JSON.stringify(state.pieces));
    currentPlayer = state.currentPlayer;
    whiteTime = state.whiteTime;
    blackTime = state.blackTime;
    whiteCapturedPieces = [...state.whiteCapturedPieces];
    blackCapturedPieces = [...state.blackCapturedPieces];
    totalMoves = state.totalMoves;
    totalCaptures = state.totalCaptures;
    totalChecks = state.totalChecks;
    moveCount = state.moveCount;
    moveNumber = state.moveNumber;
    notationHistory = [...state.notationHistory];
    moveHistory = state.moveHistory ? JSON.parse(JSON.stringify(state.moveHistory)) : [];
    whiteKingMoved = state.whiteKingMoved;
    blackKingMoved = state.blackKingMoved;
    whiteLeftRookMoved = state.whiteLeftRookMoved;
    whiteRightRookMoved = state.whiteRightRookMoved;
    blackLeftRookMoved = state.blackLeftRookMoved;
    blackRightRookMoved = state.blackRightRookMoved;
    gameOver = state.gameOver;
    gameResult = state.gameResult;
    gameMode = state.gameMode || "ai";
}

function initializeGame(mode = "ai") {
    stopActionSounds();
    if (aiTimeoutId) {
        clearTimeout(aiTimeoutId);
        aiTimeoutId = null;
    }
    gameMode = mode;
    selectedSquare = null;
    selectedRow = null;
    selectedCol = null;
    currentPlayer = "white";
    whiteKingMoved = false;
    blackKingMoved = false;
    whiteLeftRookMoved = false;
    whiteRightRookMoved = false;
    blackLeftRookMoved = false;
    blackRightRookMoved = false;
    moveHistory = [];
    moveCount = 1;
    totalMoves = 0;
    totalCaptures = 0;
    totalChecks = 0;
    moveNumber = 1;
    notationHistory = [];
    gameOver = false;
    gameResult = "";
    whiteCapturedPieces = [];
    blackCapturedPieces = [];
    whiteTime = 600;
    blackTime = 600;
    pieces = [
        ["♜","♞","♝","♛","♚","♝","♞","♜"],
        ["♟","♟","♟","♟","♟","♟","♟","♟"],
        ["","","","","","","",""],
        ["","","","","","","",""],
        ["","","","","","","",""],
        ["","","","","","","",""],
        ["♙","♙","♙","♙","♙","♙","♙","♙"],
        ["♖","♘","♗","♕","♔","♗","♘","♖"]
    ];
    const modeSelector = document.getElementById("modeSelector");
    if (modeSelector) modeSelector.value = gameMode;
    const difficulty = document.getElementById("difficulty");
    if (difficulty) difficulty.disabled = gameMode !== "ai";
    const existingModal = document.getElementById("gameOverModal");
    if (existingModal) existingModal.remove();
    document.getElementById("turn").textContent = currentPlayer === "white" ? "Turn: White" : "Turn: Black";
    document.getElementById("moveHistory").innerHTML = "";
    document.getElementById("notation").innerHTML = "";
    updateCapturedPieces();
    updateTimers();
    updateStats();
    renderBoard();
    clearHighlights();
}

function setGameMode(mode) {
    initializeGame(mode);
}

function applyCastlingIfNeeded(piece, fromRow, fromCol, toRow, toCol) {
    if (piece === "♔" && fromRow === 7 && fromCol === 4) {
        if (toRow === 7 && toCol === 6) {
            pieces[7][5] = "♖";
            pieces[7][7] = "";
            whiteRightRookMoved = true;
        }
        if (toRow === 7 && toCol === 2) {
            pieces[7][3] = "♖";
            pieces[7][0] = "";
            whiteLeftRookMoved = true;
        }
    }
    if (piece === "♚" && fromRow === 0 && fromCol === 4) {
        if (toRow === 0 && toCol === 6) {
            pieces[0][5] = "♜";
            pieces[0][7] = "";
            blackRightRookMoved = true;
        }
        if (toRow === 0 && toCol === 2) {
            pieces[0][3] = "♜";
            pieces[0][0] = "";
            blackLeftRookMoved = true;
        }
    }
}

function showHint() {
    const possibleMoves = [];
    for (let fromRow = 0; fromRow < 8; fromRow++) {
        for (let fromCol = 0; fromCol < 8; fromCol++) {
            const piece = pieces[fromRow][fromCol];
            if ((currentPlayer === "white" && isWhite(piece)) || (currentPlayer === "black" && isBlack(piece))) {
                for (let toRow = 0; toRow < 8; toRow++) {
                    for (let toCol = 0; toCol < 8; toCol++) {
                        if (!canMovePiece(piece, fromRow, fromCol, toRow, toCol)) continue;
                        const savedState = serializeGameState();
                        pieces[toRow][toCol] = piece;
                        pieces[fromRow][fromCol] = "";
                        const legal = !isKingInCheck(currentPlayer);
                        restoreGameState(savedState);
                        if (legal) possibleMoves.push({fromRow, fromCol, toRow, toCol});
                    }
                }
            }
        }
    }
    if (possibleMoves.length === 0) {
        alert("No legal hints available.");
        return;
    }
    const hint = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    alert(`Hint: ${getSquareName(hint.fromRow, hint.fromCol)} → ${getSquareName(hint.toRow, hint.toCol)}`);
}

function renderBoard() {
    board.innerHTML = "";
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const square = document.createElement("div");
            square.classList.add("square");
            square.classList.add((row + col) % 2 === 0 ? "white" : "black");
            square.innerHTML = pieces[row][col];
            square.dataset.row = row;
            square.dataset.col = col;
            square.addEventListener("click", () => handleSquareClick(row, col));
            board.appendChild(square);
        }
    }
}

function handleSquareClick(row, col) {
    if (gameOver) return;
    if (gameMode === "ai" && currentPlayer === "black") return;
    const targetPiece = pieces[row][col];

    if (!selectedSquare) {
        if ((currentPlayer === "white" && isWhite(targetPiece)) || (currentPlayer === "black" && isBlack(targetPiece))) {
            selectedSquare = board.querySelector(`[data-row="${row}"][data-col="${col}"]`);
            selectedSquare.style.border = "3px solid red";
            selectedRow = row;
            selectedCol = col;
            highlightLegalMoves(row, col);
        }
        return;
    }

    const selectedPiece = pieces[selectedRow][selectedCol];
    const destinationPiece = pieces[row][col];
    const destinationSquare = board.querySelector(`[data-row="${row}"][data-col="${col}"]`);

    if (destinationSquare === selectedSquare) {
        clearHighlights();
        clearSelection();
        return;
    }

    if (isSameColor(selectedPiece, destinationPiece)) {
        clearHighlights();
        if (selectedSquare) selectedSquare.style.border = "";
        selectedSquare = destinationSquare;
        selectedSquare.style.border = "3px solid red";
        selectedRow = row;
        selectedCol = col;
        highlightLegalMoves(row, col);
        return;
    }

    if (!canMovePiece(selectedPiece, selectedRow, selectedCol, row, col)) {
        clearHighlights();
        clearSelection();
        return;
    }

    const savedState = serializeGameState();
    const capturedPiece = pieces[row][col];
    pieces[row][col] = selectedPiece;
    pieces[selectedRow][selectedCol] = "";
    applyCastlingIfNeeded(selectedPiece, selectedRow, selectedCol, row, col);

    if (isKingInCheck(currentPlayer)) {
        pieces = savedState;
        updateBoardFromPieces();
        alert("Illegal move! Your king would remain in check.");
        clearHighlights();
        clearSelection();
        return;
    }

    if (capturedPiece) {
        if (isWhite(capturedPiece)) whiteCapturedPieces.push(capturedPiece);
        else blackCapturedPieces.push(capturedPiece);
        totalCaptures++;
    }

    updateCapturedPieces();
    promotePawn(row, col);
    addNotation(selectedPiece, row, col);
    addMoveToHistory(selectedPiece, selectedRow, selectedCol, row, col, capturedPiece);

    if (selectedPiece === "♔") whiteKingMoved = true;
    if (selectedPiece === "♚") blackKingMoved = true;
    if (selectedPiece === "♖" && selectedRow === 7 && selectedCol === 0) whiteLeftRookMoved = true;
    if (selectedPiece === "♖" && selectedRow === 7 && selectedCol === 7) whiteRightRookMoved = true;
    if (selectedPiece === "♜" && selectedRow === 0 && selectedCol === 0) blackLeftRookMoved = true;
    if (selectedPiece === "♜" && selectedRow === 0 && selectedCol === 7) blackRightRookMoved = true;

    moveHistory.push(savedState);
    totalMoves++;
    updateStats();
    clearHighlights();
    clearSelection();
    updateBoardFromPieces();

    const opponent = oppositeColor(currentPlayer);
    const opponentInCheck = isKingInCheck(opponent);
    let actionSound = capturedPiece ? "capture" : "move";

    if (isCheckmate(opponent)) {
        gameResult = `${capitalize(opponent)} is Checkmated!`;
        gameOver = true;
        actionSound = "gameOver";
        playActionSound(actionSound);
        showGameOver();
        return;
    }

    if (isStalemate(opponent)) {
        gameResult = "Stalemate! It's a draw!";
        gameOver = true;
        actionSound = "gameOver";
        playActionSound(actionSound);
        showGameOver();
        return;
    }

    if (opponentInCheck) {
        totalChecks++;
        actionSound = "check";
        playActionSound(actionSound);
        alert(`${capitalize(opponent)} King is in Check!`);
    } else {
        playActionSound(actionSound);
    }

    switchTurn();

    if (gameMode === "ai" && currentPlayer === "black") {
        if (aiTimeoutId) clearTimeout(aiTimeoutId);
        aiTimeoutId = setTimeout(() => {
            aiTimeoutId = null;
            aiMove();
        }, 500);
    }
}

function oppositeColor(color) {
    return color === "white" ? "black" : "white";
}

function capitalize(value) {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function updateBoardFromPieces() {
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            updateSquare(row, col);
        }
    }
}

function updateCapturedPieces() {
    document.getElementById("whiteCaptured").textContent = whiteCapturedPieces.join(" ");
    document.getElementById("blackCaptured").textContent = blackCapturedPieces.join(" ");
}

function clearHighlights() {
    document.querySelectorAll(".square").forEach(square => {
        square.style.backgroundColor = "";
    });
}

function highlightLegalMoves(row, col) {
    clearHighlights();
    const piece = pieces[row][col];
    for (let targetRow = 0; targetRow < 8; targetRow++) {
        for (let targetCol = 0; targetCol < 8; targetCol++) {
            if (canMovePiece(piece, row, col, targetRow, targetCol)) {
                const square = board.querySelector(`[data-row="${targetRow}"][data-col="${targetCol}"]`);
                if (square) square.style.backgroundColor = "lightgreen";
            }
        }
    }
}

function undoMove() {
    if (moveHistory.length === 0) return;
    stopActionSounds();
    if (aiTimeoutId) {
        clearTimeout(aiTimeoutId);
        aiTimeoutId = null;
    }
    const previousState = moveHistory.pop();
    restoreGameState(previousState);
    updateBoardFromPieces();
    document.getElementById("moveHistory").innerHTML = "";
    notationHistory.forEach((move, index) => {
        const item = document.createElement("li");
        item.textContent = move;
        document.getElementById("moveHistory").appendChild(item);
    });
    updateTimers();
    updateCapturedPieces();
    updateStats();
    document.getElementById("turn").textContent = currentPlayer === "white" ? "Turn: White" : "Turn: Black";
}

function resetGame() {
    initializeGame(gameMode);
}

function restartGame() {
    initializeGame(gameMode);
}

function hasAnyLegalMove(color) {
    for (let fromRow = 0; fromRow < 8; fromRow++) {
        for (let fromCol = 0; fromCol < 8; fromCol++) {
            const piece = pieces[fromRow][fromCol];
            if ((color === "white" && isWhite(piece)) || (color === "black" && isBlack(piece))) {
                for (let toRow = 0; toRow < 8; toRow++) {
                    for (let toCol = 0; toCol < 8; toCol++) {
                        if (!canMovePiece(piece, fromRow, fromCol, toRow, toCol)) continue;
                        const savedState = JSON.parse(JSON.stringify(pieces));
                        const capturedPiece = pieces[toRow][toCol];
                        pieces[toRow][toCol] = piece;
                        pieces[fromRow][fromCol] = "";
                        const legal = !isKingInCheck(color);
                        pieces = savedState;
                        pieces[toRow][toCol] = capturedPiece;
                        if (legal) return true;
                    }
                }
            }
        }
    }
    return false;
}

function isKingInCheck(color) {
    const kingPiece = color === "white" ? "♔" : "♚";
    let kingRow = -1;
    let kingCol = -1;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            if (pieces[row][col] === kingPiece) {
                kingRow = row;
                kingCol = col;
            }
        }
    }
    if (kingRow < 0) return false;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = pieces[row][col];
            if ((color === "white" && isBlack(piece)) || (color === "black" && isWhite(piece))) {
                if (canMovePiece(piece, row, col, kingRow, kingCol)) return true;
            }
        }
    }
    return false;
}

function isCheckmate(color) {
    return isKingInCheck(color) && !hasAnyLegalMove(color);
}

function isStalemate(color) {
    return !isKingInCheck(color) && !hasAnyLegalMove(color);
}

function addMoveToHistory(piece, fromRow, fromCol, toRow, toCol, capturedPiece) {
    const list = document.getElementById("moveHistory");
    const item = document.createElement("li");
    const toSquare = getSquareName(toRow, toCol);
    const moveString = `${moveCount}. ${getPieceLetter(piece)}${capturedPiece ? "x" : ""}${toSquare}`;
    item.textContent = moveString;
    list.appendChild(item);
    moveCount++;
}

function aiMove() {
    if (gameOver) return;
    const possibleMoves = [];
    for (let fromRow = 0; fromRow < 8; fromRow++) {
        for (let fromCol = 0; fromCol < 8; fromCol++) {
            const piece = pieces[fromRow][fromCol];
            if (!isBlack(piece)) continue;
            for (let toRow = 0; toRow < 8; toRow++) {
                for (let toCol = 0; toCol < 8; toCol++) {
                    if (!canMovePiece(piece, fromRow, fromCol, toRow, toCol)) continue;
                    const savedState = JSON.parse(JSON.stringify(pieces));
                    const capturedPiece = pieces[toRow][toCol];
                    pieces[toRow][toCol] = piece;
                    pieces[fromRow][fromCol] = "";
                    const legal = !isKingInCheck("black");
                    pieces = savedState;
                    pieces[toRow][toCol] = capturedPiece;
                    if (legal) possibleMoves.push({fromRow, fromCol, toRow, toCol});
                }
            }
        }
    }
    if (possibleMoves.length === 0) {
        if (isCheckmate("black")) {
            gameResult = "White is Checkmated!";
            gameOver = true;
            playActionSound("gameOver");
            showGameOver();
            return;
        }
        if (isStalemate("black")) {
            gameResult = "Stalemate! It's a draw!";
            gameOver = true;
            playActionSound("gameOver");
            showGameOver();
            return;
        }
        return;
    }
    const difficulty = document.getElementById("difficulty").value.toLowerCase();
    let selectedMove;
    if (difficulty === "easy") {
        selectedMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    } else {
        selectedMove = getBestMove(possibleMoves) || possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
    }
    const savedState = serializeGameState();
    const selectedPiece = pieces[selectedMove.fromRow][selectedMove.fromCol];
    const capturedPiece = pieces[selectedMove.toRow][selectedMove.toCol];
    pieces[selectedMove.toRow][selectedMove.toCol] = selectedPiece;
    pieces[selectedMove.fromRow][selectedMove.fromCol] = "";
    applyCastlingIfNeeded(selectedPiece, selectedMove.fromRow, selectedMove.fromCol, selectedMove.toRow, selectedMove.toCol);
    if (capturedPiece) {
        whiteCapturedPieces.push(capturedPiece);
        totalCaptures++;
    }
    updateCapturedPieces();
    promotePawn(selectedMove.toRow, selectedMove.toCol);
    addNotation(selectedPiece, selectedMove.toRow, selectedMove.toCol);
    moveHistory.push(savedState);
    addMoveToHistory(selectedPiece, selectedMove.fromRow, selectedMove.fromCol, selectedMove.toRow, selectedMove.toCol, capturedPiece);
    totalMoves++;
    updateStats();
    updateBoardFromPieces();

    const isWhiteInCheck = isKingInCheck("white");
    let actionSound = capturedPiece ? "capture" : "move";

    if (isCheckmate("white")) {
        gameResult = "White is Checkmated!";
        gameOver = true;
        actionSound = "gameOver";
        playActionSound(actionSound);
        showGameOver();
        return;
    }

    if (isStalemate("white")) {
        gameResult = "Stalemate! It's a draw!";
        gameOver = true;
        actionSound = "gameOver";
        playActionSound(actionSound);
        showGameOver();
        return;
    }

    if (isWhiteInCheck) {
        totalChecks++;
        actionSound = "check";
        playActionSound(actionSound);
        alert("White King is in Check!");
    } else {
        playActionSound(actionSound);
    }

    switchTurn();
}

function getBestMove(possibleMoves) {
    let bestMove = null;
    let bestScore = -Infinity;
    for (const move of possibleMoves) {
        const savedState = JSON.parse(JSON.stringify(pieces));
        const piece = pieces[move.fromRow][move.fromCol];
        const capturedPiece = pieces[move.toRow][move.toCol];
        pieces[move.toRow][move.toCol] = piece;
        pieces[move.fromRow][move.fromCol] = "";
        const score = minimax(2, false);
        pieces = savedState;
        pieces[move.toRow][move.toCol] = capturedPiece;
        if (score > bestScore) {
            bestScore = score;
            bestMove = move;
        }
    }
    return bestMove;
}

function getPieceValue(piece) {
    switch (piece) {
        case "♟":
        case "♙": return 1;
        case "♞":
        case "♘": return 3;
        case "♝":
        case "♗": return 3;
        case "♜":
        case "♖": return 5;
        case "♛":
        case "♕": return 9;
        case "♚":
        case "♔": return 100;
        default: return 0;
    }
}

function evaluateBoard() {
    let score = 0;
    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            const piece = pieces[row][col];
            if (isBlack(piece)) score += getPieceValue(piece);
            else if (isWhite(piece)) score -= getPieceValue(piece);
        }
    }
    return score;
}

function minimax(depth, isMaximizing) {
    if (depth === 0) return evaluateBoard();
    if (isMaximizing) {
        let bestScore = -Infinity;
        for (let fromRow = 0; fromRow < 8; fromRow++) {
            for (let fromCol = 0; fromCol < 8; fromCol++) {
                const piece = pieces[fromRow][fromCol];
                if (!isBlack(piece)) continue;
                for (let toRow = 0; toRow < 8; toRow++) {
                    for (let toCol = 0; toCol < 8; toCol++) {
                        if (!canMovePiece(piece, fromRow, fromCol, toRow, toCol)) continue;
                        const savedState = JSON.parse(JSON.stringify(pieces));
                        const capturedPiece = pieces[toRow][toCol];
                        pieces[toRow][toCol] = piece;
                        pieces[fromRow][fromCol] = "";
                        const score = minimax(depth - 1, false);
                        pieces = savedState;
                        pieces[toRow][toCol] = capturedPiece;
                        bestScore = Math.max(score, bestScore);
                    }
                }
            }
        }
        return bestScore;
    } else {
        let bestScore = Infinity;
        for (let fromRow = 0; fromRow < 8; fromRow++) {
            for (let fromCol = 0; fromCol < 8; fromCol++) {
                const piece = pieces[fromRow][fromCol];
                if (!isWhite(piece)) continue;
                for (let toRow = 0; toRow < 8; toRow++) {
                    for (let toCol = 0; toCol < 8; toCol++) {
                        if (!canMovePiece(piece, fromRow, fromCol, toRow, toCol)) continue;
                        const savedState = JSON.parse(JSON.stringify(pieces));
                        const capturedPiece = pieces[toRow][toCol];
                        pieces[toRow][toCol] = piece;
                        pieces[fromRow][fromCol] = "";
                        const score = minimax(depth - 1, true);
                        pieces = savedState;
                        pieces[toRow][toCol] = capturedPiece;
                        bestScore = Math.min(score, bestScore);
                    }
                }
            }
        }
        return bestScore;
    }
}

function getPieceLetter(piece) {
    switch (piece) {
        case "♘":
        case "♞": return "N";
        case "♗":
        case "♝": return "B";
        case "♖":
        case "♜": return "R";
        case "♕":
        case "♛": return "Q";
        case "♔":
        case "♚": return "K";
        default: return "";
    }
}

function getSquareName(row, col) {
    return String.fromCharCode(97 + col) + (8 - row);
}

function addNotation(piece, row, col) {
    const move = getPieceLetter(piece) + getSquareName(row, col);
    notationHistory.push(`${moveNumber}. ${move}`);
    moveNumber++;
    document.getElementById("notation").innerHTML = notationHistory.join("<br>");
}

function updateTimers() {
    document.getElementById("whiteTimer").textContent = `White: ${String(Math.floor(whiteTime / 60)).padStart(2, "0")}:${String(whiteTime % 60).padStart(2, "0")}`;
    document.getElementById("blackTimer").textContent = `Black: ${String(Math.floor(blackTime / 60)).padStart(2, "0")}:${String(blackTime % 60).padStart(2, "0")}`;
}

function showGameOver() {
    const existing = document.getElementById("gameOverModal");
    if (existing) existing.remove();
    const resultDiv = document.createElement("div");
    resultDiv.id = "gameOverModal";
    resultDiv.style.position = "fixed";
    resultDiv.style.top = "50%";
    resultDiv.style.left = "50%";
    resultDiv.style.transform = "translate(-50%, -50%)";
    resultDiv.style.background = "white";
    resultDiv.style.color = "black";
    resultDiv.style.padding = "30px";
    resultDiv.style.border = "3px solid black";
    resultDiv.style.zIndex = "1000";
    resultDiv.innerHTML = `<h1>🏆 ${gameResult}</h1><button onclick="restartGame()">Play Again</button>`;
    document.body.appendChild(resultDiv);
}

function toggleDarkMode() {
    document.body.classList.toggle("dark-mode");
}

function updateStats() {
    document.getElementById("stats").innerHTML = `Moves: ${totalMoves}<br>Captures: ${totalCaptures}<br>Checks: ${totalChecks}`;
}

function changeTheme(theme) {
    document.body.classList.remove("classic", "wood", "blue");
    if (theme) document.body.classList.add(theme);
}

function saveGame() {
    const saveState = serializeGameState();
    localStorage.setItem("chessGameState", JSON.stringify(saveState));
    alert("Game saved!");
}

function loadGame() {
    const savedState = JSON.parse(localStorage.getItem("chessGameState"));
    if (!savedState) {
        alert("No saved game found.");
        return;
    }
    stopActionSounds();
    if (aiTimeoutId) {
        clearTimeout(aiTimeoutId);
        aiTimeoutId = null;
    }
    restoreGameState(savedState);
    clearSelection();
    clearHighlights();
    const difficulty = document.getElementById("difficulty");
    if (difficulty) difficulty.disabled = gameMode !== "ai";
    const modeSelector = document.getElementById("modeSelector");
    if (modeSelector) modeSelector.value = gameMode;
    document.getElementById("moveHistory").innerHTML = "";
    notationHistory.forEach(move => {
        const item = document.createElement("li");
        item.textContent = move;
        document.getElementById("moveHistory").appendChild(item);
    });
    document.getElementById("notation").innerHTML = notationHistory.join("<br>");
    updateBoardFromPieces();
    updateTimers();
    updateCapturedPieces();
    updateStats();
    document.getElementById("turn").textContent = currentPlayer === "white" ? "Turn: White" : "Turn: Black";
    if (gameMode === "ai" && currentPlayer === "black" && !gameOver) {
        if (aiTimeoutId) clearTimeout(aiTimeoutId);
        aiTimeoutId = setTimeout(() => {
            aiTimeoutId = null;
            aiMove();
        }, 500);
    }
    alert("Game loaded!");
}

setInterval(() => {
    if (gameOver) return;
    if (currentPlayer === "white") whiteTime--;
    else blackTime--;
    updateTimers();
    if (whiteTime <= 0) {
        gameResult = "Black wins on time!";
        gameOver = true;
        showGameOver();
    }
    if (blackTime <= 0) {
        gameResult = "White wins on time!";
        gameOver = true;
        showGameOver();
    }
}, 1000);

initializeGame(gameMode);
// Respect persisted chess sound setting
try {
    const chessSoundEnabled = localStorage.getItem('chess_sound');
    if (chessSoundEnabled === null || chessSoundEnabled === '1') {
        backgroundMusic.play().catch(() => {});
    } else {
        const btn = document.getElementById('musicToggleButton');
        if (btn) btn.textContent = "🔇 Unmute Music";
    }
} catch (e) {
    backgroundMusic.play().catch(() => {});
}
