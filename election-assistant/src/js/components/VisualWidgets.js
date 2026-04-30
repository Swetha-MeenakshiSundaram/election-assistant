import { State } from '../core/State.js';

export class VisualWidgets {
    constructor() {
        this.container = document.getElementById('dynamicVisuals');
        State.subscribe('activeWidget', this.render.bind(this));
    }

    render() {
        const { activeWidget, widgetData } = State.state;
        
        if (!activeWidget || !widgetData) return;

        // Clear container
        this.container.innerHTML = '';

        if (activeWidget === 'timeline' || (widgetData.deadlines && widgetData.state)) {
            this.renderTimeline(widgetData);
        } else if (activeWidget === 'location' || widgetData.locationName) {
            this.renderLocation(widgetData);
        }
    }

    renderTimeline(data) {
        let html = `
            <div class="glass-card decorative widget-enter">
                <h3>Election Timeline: ${data.state || 'General'}</h3>
                <div class="steps-container">
        `;

        const deadlines = data.deadlines || [];
        deadlines.forEach(item => {
            html += `
                <div class="step-item">
                    <strong>${item.event}</strong>
                    <p>Date: ${item.date}</p>
                </div>
            `;
        });

        html += `</div></div>`;
        this.container.innerHTML = html;
    }

    renderLocation(data) {
        let html = `
            <div class="glass-card decorative widget-enter">
                <h3>Your Polling Location</h3>
                <div style="margin-top: 1rem;">
                    <strong>${data.locationName}</strong>
                    <p style="margin: 0.5rem 0;">📍 ${data.address}</p>
                    <p>🕒 Hours: ${data.hours}</p>
                </div>
                <div class="map-placeholder" style="margin-top: 1rem; width: 100%; height: 150px; background: rgba(0,0,0,0.2); border-radius: 8px; display: flex; align-items: center; justify-content: center;">
                    <em>Interactive Map Loading...</em>
                </div>
            </div>
        `;
        this.container.innerHTML = html;
    }
}
