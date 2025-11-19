/* js/app.js */

document.addEventListener('DOMContentLoaded', () => {

    // --- 1. CONFIGURACIÓN ---
    const API_URL = 'http://52.87.23.14:5500';
    const WS_URL = 'ws://52.87.23.14:5500/ws';
    const CLIENT_ID = 2; 

    // (Función de Utilidad para la pausa)
    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    // Mapeo de IDs de botones a IDs de movimiento
    const BUTTON_MAP = {
        'btn-adelante': 1, 'btn-atras': 2, 'btn-detener': 3,
        'btn-vuelta-adelante-der': 4, 'btn-vuelta-adelante-izq': 5,
        'btn-vuelta-atras-der': 6, 'btn-vuelta-atras-izq': 7,
        'btn-giro-90-der': 8, 'btn-giro-90-izq': 9,
        'btn-giro-360-der': 10, 'btn-giro-360-izq': 11
    };
    
    // Mapeo de valores del slider a velocidad real
    const SPEED_MAP = {
        '1': 150, '2': 200, '3': 255
    };

    // --- 2. SELECCIÓN DE ELEMENTOS ---
    const movementButtons = document.querySelectorAll('#movement-grid .btn-nothing');
    const speedSlider = document.getElementById('speed-slider');
    const dataLog = document.getElementById('data-log');

    // Elementos del Modal "Crear Demo"
    const btnCreateDemoOpen = document.getElementById('btn-create-demo');
    const btnSaveDemo = document.getElementById('btn-save-demo');
    const createDemoModalElement = document.getElementById('createDemoModal');
    const createDemoModal = new bootstrap.Modal(createDemoModalElement);
    const demoNameInput = document.getElementById('demo-name-input');
    const demoMoveCheckboxes = document.querySelectorAll('#demo-move-list input[type="checkbox"]');
    
    let selectedDemoSteps = []; 

    // Elementos del Modal "Repetir Demo"
    const btnRepeatDemoOpen = document.getElementById('btn-repeat-demo');
    const repeatDemoModalElement = document.getElementById('repeatDemoModal');
    const repeatDemoModal = new bootstrap.Modal(repeatDemoModalElement);
    const demoListContainer = document.getElementById('demo-list-container');

    // Elementos del Modal "Detalles Demo"
    const demoDetailsModalElement = document.getElementById('demoDetailsModal');
    const demoDetailsModal = new bootstrap.Modal(demoDetailsModalElement);
    const demoStepsContainer = document.getElementById('demo-steps-container');
    const btnDemoBack = document.getElementById('btn-demo-back');
    const btnDemoExecute = document.getElementById('btn-demo-execute');

    // Elementos del Modal "Ejecutando"
    const executingDemoModalElement = document.getElementById('executingDemoModal');
    const executingDemoModal = new bootstrap.Modal(executingDemoModalElement);
    const executingDemoModalLabel = document.getElementById('executingDemoModalLabel');

    let currentDemoId = null;
    let currentDemoName = null; 


    // --- 3. LÓGICA DE VELOCIDAD ---
    // (Sin cambios)
    let currentSpeed = SPEED_MAP[speedSlider.value]; 
    speedSlider.addEventListener('input', () => {
        currentSpeed = SPEED_MAP[speedSlider.value];
        console.log(`Velocidad actualizada a: ${currentSpeed}`);
    });

    // --- 4. LÓGICA DE MOVIMIENTO (HTTP FETCH) ---
    // (Sin cambios)
    const sendMovement = async (movementId) => {
        const bodyData = {
            id_client: CLIENT_ID,
            id_mov_type: movementId,
            move_speed: currentSpeed
        };
        console.log('Enviando movimiento (fetch):', bodyData);
        try {
            const response = await fetch(`${API_URL}/movimientos`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bodyData)
            });
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            const result = await response.json();
            console.log('Respuesta de API:', result);
        } catch (error) {
            console.error('Error al enviar el movimiento:', error);
        }
    };
    movementButtons.forEach(button => {
        button.addEventListener('click', () => {
            const movementId = BUTTON_MAP[button.id];
            if (movementId) sendMovement(movementId);
        });
    });

    // --- 5. LÓGICA DE CREAR DEMO (MODIFICADA) ---
    
    // (Abrir modal y guardar orden no cambian)
    btnCreateDemoOpen.addEventListener('click', () => {
        demoNameInput.value = '';
        selectedDemoSteps = [];
        demoMoveCheckboxes.forEach(cb => cb.checked = false);
        createDemoModal.show();
    });
    demoMoveCheckboxes.forEach(checkbox => {
        checkbox.addEventListener('change', () => {
            const movementId = checkbox.value;
            if (checkbox.checked) {
                selectedDemoSteps.push(movementId);
            } else {
                selectedDemoSteps = selectedDemoSteps.filter(id => id !== movementId);
            }
            console.log('Orden de pasos:', selectedDemoSteps);
        });
    });

    // --- ¡LÓGICA DEL BOTÓN "CREATE" MODIFICADA! ---
    btnSaveDemo.addEventListener('click', async () => {
        const sequenceName = demoNameInput.value.trim();
        
        if (!sequenceName) {
            alert('Por favor, ingresa un nombre para la secuencia.');
            return;
        }
        if (selectedDemoSteps.length === 0) {
            alert('Por favor, selecciona al menos un movimiento.');
            return;
        }
        
        const idsString = selectedDemoSteps.join(',');
        const bodyData = {
            nombre_secuencia: sequenceName,
            ids_movimientos: idsString
        };

        console.log('Enviando nueva secuencia:', bodyData);
        
        let errorMessage = null; // Para guardar un error si ocurre

        try {
            // (Requisito 1) Ejecutar el endpoint /secuencias
            const response = await fetch(`${API_URL}/secuencias`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(bodyData)
            });
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            
            const result = await response.json();
            console.log('Respuesta de API (demo creada):', result);
            
            // Ocultar el modal de creación
            createDemoModal.hide();

            // (Requisito 3) Mostrar el modal de carga
            executingDemoModalLabel.textContent = `Demo "${sequenceName}" creada, ejecutando...`;
            executingDemoModal.show();
            
            // (Requisito 2) Ejecutar el endpoint /secuencias/ultima/pasos
            // Esto disparará el nuevo evento 'last_demo_steps' desde la API
            await fetch(`${API_URL}/secuencias/ultima/pasos`);
            
        } catch (error) {
            console.error('Error al crear la secuencia:', error);
            errorMessage = error.message; // Guardamos el error
            createDemoModal.hide(); // Asegurarse de cerrar el modal de creación
        }
        
        // (Requisito 3) Esperar 2 segundos
        await sleep(2000);
        
        // (Requisito 3) Ocultar el modal de carga
        executingDemoModal.hide();
        
        // Mostrar error si hubo uno
        if (errorMessage) {
            alert(`Error al crear la secuencia: ${errorMessage}`);
        }
    });


    // --- 6. LÓGICA DE REPETIR DEMO ---
    // (Esta sección no cambia)
    btnRepeatDemoOpen.addEventListener('click', async () => {
        console.log('Abriendo modal de repetir demo...');
        demoListContainer.innerHTML = '<p class="text-center">Cargando demos...</p>';
        repeatDemoModal.show();
        
        try {
            const response = await fetch(`${API_URL}/secuencias/todas`);
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            const demos = await response.json();
            demoListContainer.innerHTML = '';
            
            if (demos.length === 0) {
                demoListContainer.innerHTML = '<p class="text-center">No hay demos guardadas.</p>';
                return;
            }

            demos.forEach(demo => {
                const demoCard = document.createElement('div');
                demoCard.className = 'demo-card';
                demoCard.innerHTML = `
                    <div class="demo-card-info">
                        <strong>${demo.name}</strong>
                        <span>ID: ${demo.id_sequence}</span>
                        <span>Número de movimientos: ${demo.total_pasos}</span>
                    </div>
                    <button class="btn btn-nothing btn-sm btn-details" data-id="${demo.id_sequence}" data-name="${demo.name}">
                        Detalles
                    </button>
                `;
                demoListContainer.appendChild(demoCard);
            });

            document.querySelectorAll('.btn-details').forEach(button => {
                button.addEventListener('click', async (e) => {
                    currentDemoId = e.target.dataset.id;
                    currentDemoName = e.target.dataset.name; 
                    
                    console.log(`Viendo detalles de la demo ID: ${currentDemoId}, Nombre: ${currentDemoName}`);
                    demoStepsContainer.innerHTML = '<p class="text-center">Cargando pasos...</p>';
                    repeatDemoModal.hide();
                    demoDetailsModal.show();

                    try {
                        const response = await fetch(`${API_URL}/secuencias/pasos-nombres/${currentDemoId}`);
                        if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
                        let steps = await response.json();
                        if (!Array.isArray(steps)) {
                            steps = [steps];
                        }
                        demoStepsContainer.innerHTML = '';
                        steps.forEach(step => {
                            const stepItem = document.createElement('div');
                            stepItem.className = 'list-group-item';
                            stepItem.textContent = step.movimiento;
                            demoStepsContainer.appendChild(stepItem);
                        });
                    } catch (error) {
                        console.error('Error al cargar los pasos:', error);
                        demoStepsContainer.innerHTML = `<p class="text-danger text-center">Error al cargar pasos: ${error.message}</p>`;
                    }
                });
            });

        } catch (error) {
            console.error('Error al cargar las demos:', error);
            demoListContainer.innerHTML = `<p class="text-danger text-center">Error al cargar: ${error.message}</p>`;
        }
    });

    // (Botón "Regresar" - sin cambios)
    btnDemoBack.addEventListener('click', () => {
        demoDetailsModal.hide();
        repeatDemoModal.show();
        currentDemoId = null; 
        currentDemoName = null; 
        console.log('Regresando a la lista de demos. ID y Nombre reseteados.');
    });

    // (Botón "Ejecutar" - sin cambios)
    btnDemoExecute.addEventListener('click', async () => {
        if (!currentDemoId || !currentDemoName) {
            alert('Error: No se ha seleccionado ningún ID o Nombre de demo.');
            return;
        }
        console.log(`Ejecutando demo: ${currentDemoName} (ID: ${currentDemoId})`);
        
        let errorMessage = null; 

        demoDetailsModal.hide();
        executingDemoModalLabel.textContent = `Ejecutando: ${currentDemoName}...`; 
        executingDemoModal.show();

        try {
            const response = await fetch(`${API_URL}/secuencias/pasos/${currentDemoId}`);
            if (!response.ok) throw new Error(`Error HTTP: ${response.status}`);
            const result = await response.json();
            console.log('Respuesta de API (pasos para ejecutar):', result);
        } catch (error) {
            console.error('Error al ejecutar la secuencia:', error);
            errorMessage = error.message; 
        }

        await sleep(2000);
        executingDemoModal.hide();
        
        if (errorMessage) {
            alert(`Error al ejecutar la secuencia: ${errorMessage}`);
        }
        
        currentDemoId = null; 
        currentDemoName = null;
    });


    // --- 7. LÓGICA DE WEBSOCKET (PUSH) (MODIFICADA) ---
    
    function connectWebSocket() {
        console.log('Iniciando conexión WebSocket...');
        const socket = new WebSocket(WS_URL);
        socket.onopen = () => {
            console.log('Conectado al servidor WebSocket.');
        };

        socket.onmessage = (event) => {
            const message = JSON.parse(event.data);

            if (message.event === 'update_last_movement') {
                console.log('Evento "update_last_movement" recibido:', message.data);
                const prettyData = JSON.stringify(message.data, null, 2);
                dataLog.value = prettyData;
            }
            if (message.event === 'update_movement_history') {
                console.log('Evento "update_movement_history" recibido (ignorado en el log).');
            }
            
            // --- (Requisito 4) ELIMINADO 'new_demo_created' ---
            // if (message.event === 'new_demo_created') { ... }

            if (message.event === 'execute_demo_steps') {
                console.log('Evento "execute_demo_steps" recibido (ignorado en el log).');
            }
            
            // --- (Requisito 4) NUEVO EVENTO (ignorado en el log por ahora) ---
            if (message.event === 'last_demo_steps') {
                console.log('Evento "last_demo_steps" (demo recién creada) recibido (ignorado en el log).');
            }
        };

        socket.onclose = (event) => {
            console.log('WebSocket desconectado. Intentando reconectar en 3 segundos...');
            setTimeout(connectWebSocket, 3000);
        };
        socket.onerror = (error) => {
            console.error('Error de WebSocket:', error);
        };
    }

    // --- 8. INICIAR LA APLICACIÓN ---
    connectWebSocket();
});