// Enhanced Location Service for Urban Mechanic
class LocationService {
    constructor() {
        this.watchId = null;
        this.lastKnownPosition = null;
        this.isWatching = false;
        this.callbacks = {
            success: [],
            error: [],
            update: []
        };
        
        // Mumbai coordinates as fallback
        this.defaultLocation = {
            lat: 19.0760,
            lng: 72.8777,
            accuracy: null
        };
    }

    // Get current location with high accuracy
    async getCurrentLocation(options = {}) {
        const defaultOptions = {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
        };

        const finalOptions = { ...defaultOptions, ...options };

        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocation is not supported by this browser'));
                return;
            }

            // Try high accuracy first
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const location = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        timestamp: position.timestamp
                    };
                    
                    this.lastKnownPosition = location;
                    this.triggerCallbacks('success', location);
                    resolve(location);
                },
                (error) => {
                    console.warn('High accuracy location failed, trying fallback:', error);
                    
                    // Try with lower accuracy
                    const fallbackOptions = {
                        ...finalOptions,
                        enableHighAccuracy: false,
                        timeout: 5000
                    };
                    
                    navigator.geolocation.getCurrentPosition(
                        (position) => {
                            const location = {
                                lat: position.coords.latitude,
                                lng: position.coords.longitude,
                                accuracy: position.coords.accuracy,
                                timestamp: position.timestamp
                            };
                            
                            this.lastKnownPosition = location;
                            this.triggerCallbacks('success', location);
                            resolve(location);
                        },
                        (fallbackError) => {
                            console.error('All location attempts failed:', fallbackError);
                            this.triggerCallbacks('error', fallbackError);
                            
                            // Return default location
                            resolve(this.defaultLocation);
                        },
                        fallbackOptions
                    );
                },
                finalOptions
            );
        });
    }

    // Watch position for continuous updates
    startWatching(options = {}) {
        if (this.isWatching) {
            console.warn('Already watching location');
            return;
        }

        const defaultOptions = {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 30000 // 30 seconds
        };

        const finalOptions = { ...defaultOptions, ...options };

        if (!navigator.geolocation) {
            this.triggerCallbacks('error', new Error('Geolocation not supported'));
            return;
        }

        this.watchId = navigator.geolocation.watchPosition(
            (position) => {
                const location = {
                    lat: position.coords.latitude,
                    lng: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: position.timestamp
                };
                
                this.lastKnownPosition = location;
                this.triggerCallbacks('update', location);
            },
            (error) => {
                console.error('Watch position error:', error);
                this.triggerCallbacks('error', error);
            },
            finalOptions
        );

        this.isWatching = true;
        console.log('Started watching location');
    }

    // Stop watching position
    stopWatching() {
        if (this.watchId !== null) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
            this.isWatching = false;
            console.log('Stopped watching location');
        }
    }

    // Calculate distance between two points (Haversine formula)
    calculateDistance(lat1, lng1, lat2, lng2) {
        const R = 6371; // Earth's radius in kilometers
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLng = (lng2 - lng1) * Math.PI / 180;
        const a = 
            Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLng/2) * Math.sin(dLng/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        return R * c; // Distance in kilometers
    }

    // Add callback for location events
    on(event, callback) {
        if (this.callbacks[event]) {
            this.callbacks[event].push(callback);
        }
    }

    // Remove callback
    off(event, callback) {
        if (this.callbacks[event]) {
            const index = this.callbacks[event].indexOf(callback);
            if (index > -1) {
                this.callbacks[event].splice(index, 1);
            }
        }
    }

    // Trigger callbacks
    triggerCallbacks(event, data) {
        if (this.callbacks[event]) {
            this.callbacks[event].forEach(callback => {
                try {
                    callback(data);
                } catch (error) {
                    console.error('Callback error:', error);
                }
            });
        }
    }

    // Get last known position
    getLastKnownPosition() {
        return this.lastKnownPosition;
    }

    // Check if location is recent (within 5 minutes)
    isLocationRecent(location) {
        if (!location || !location.timestamp) return false;
        const now = Date.now();
        const fiveMinutes = 5 * 60 * 1000;
        return (now - location.timestamp) < fiveMinutes;
    }

    // Get location accuracy level
    getAccuracyLevel(accuracy) {
        if (!accuracy) return 'unknown';
        if (accuracy <= 10) return 'excellent';
        if (accuracy <= 50) return 'good';
        if (accuracy <= 100) return 'fair';
        return 'poor';
    }

    // Format location for display
    formatLocation(location) {
        if (!location) return 'Location unavailable';
        
        const accuracyLevel = this.getAccuracyLevel(location.accuracy);
        const accuracyText = location.accuracy ? `±${Math.round(location.accuracy)}m` : 'Unknown accuracy';
        
        return {
            coordinates: `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)}`,
            accuracy: accuracyText,
            level: accuracyLevel,
            isRecent: this.isLocationRecent(location)
        };
    }
}

// Export for use in other files
window.LocationService = LocationService;
