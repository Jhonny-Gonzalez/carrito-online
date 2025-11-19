/* js/monitor.js */

document.addEventListener('DOMContentLoaded', () => {
    
    // --- 1. CONFIGURACIÓN ACTUALIZADA ---
    // IMPORTANTE: Usar 'wss://' (WebSocket Secure)
    const WS_URL = 'wss://api.carritoiot.online/ws';

    // --- 2. SELECCIÓN DE ELEMENTOS ---
    const boxLastMove = document.getElementById('log-last-move');
    const boxLast10Moves = document.getElementById('log-last-10-moves');
    const boxLast20Demos = document.getElementById('log-last-20-demos');
    const boxLastObstacle = document.getElementById('log-last-obstacle');
    const boxLast10Obstacles = document.getElementById('log-last-10-obstacles');
    
    // Función auxiliar para mostrar JSON en los textareas
    const updateBox = (element, data) => {
        if (element) {
            if (data === null || data === undefined) {
                element.value = "(No hay datos disponibles)";
                return;
            }
            if (Array.isArray(data) && data.length === 0) {
                element.value = "(No hay datos disponibles)";
                return;
            }
            if (typeof data === 'object' && Object.keys(data).length === 0) {
                element.value = "(No hay datos disponibles)";
                return;
            }
            element.value = JSON.stringify(data, null, 2); 
        }
    };
    
    // --- 3. LÓGICA DE WEBSOCKET (PUSH) ---
    
    function connectWebSocket() {
        console.log('Iniciando conexión WebSocket...');
        
        const socket = new WebSocket(WS_URL);

        socket.onopen = () => {
            console.log('Conectado al servidor WebSocket.');
            setTimeout(() => {
                if (boxLastMove.value === '') boxLastMove.value = "Esperando eventos...";
                if (boxLast10Moves.value === '') boxLast10Moves.value = "Esperando eventos...";
                if (boxLast20Demos.value === '') boxLast20Demos.value = "Esperando eventos...";
                if (boxLastObstacle.value === '') boxLastObstacle.value = "Esperando eventos...";
                if (boxLast10Obstacles.value === '') boxLast10Obstacles.value = "Esperando eventos...";
            }, 1000);
        };

        socket.onmessage = (event) => {
            const message = JSON.parse(event.data);

            if (message.event === 'update_last_movement') {
                updateBox(boxLastMove, message.data);
            }
            if (message.event === 'update_movement_history') {
                updateBox(boxLast10Moves, message.data);
            }
            if (message.event === 'update_demo_list') {
                updateBox(boxLast20Demos, message.data);
            }
            if (message.event === 'update_last_obstacle') {
                updateBox(boxLastObstacle, message.data);
            }
            if (message.event === 'update_obstacle_history') {
                updateBox(boxLast10Obstacles, message.data);
            }
        };

        socket.onclose = (event) => {
            console.log('WebSocket desconectado. Intentando reconectar en 3 segundos...');
            const msg = "Desconectado - Reconectando...";
            updateBox(boxLastMove, { error: msg });
            updateBox(boxLast10Moves, { error: msg });
            updateBox(boxLast20Demos, { error: msg });
            updateBox(boxLastObstacle, { error: msg });
            updateBox(boxLast10Obstacles, { error: msg });
            
            setTimeout(connectWebSocket, 3000);
        };

        socket.onerror = (error) => {
            console.error('Error de WebSocket:', error);
        };
    }

    // --- 4. INICIAR LA APLICACIÓN ---
    connectWebSocket();
    
    window.clearLogs = function() {
        if (confirm('¿Estás seguro de que quieres limpiar todos los logs?')) {
            updateBox(boxLastMove, null);
            updateBox(boxLast10Moves, null);
            updateBox(boxLast20Demos, null);
            updateBox(boxLastObstacle, null);
            updateBox(boxLast10Obstacles, null);
        }
    };
});