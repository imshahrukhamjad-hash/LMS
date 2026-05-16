const mongoose = require('mongoose');
const Course = require('../modules/course/model');
const dotenv = require('dotenv');

dotenv.config();

describe('Course Model - Location Integration', () => {
    beforeAll(async () => {
        // Use a test database if possible, or just connect to the current one
        // For simplicity, we'll just check if the model fields are defined
    });

    it('should create a course with location coordinates', async () => {
        const courseData = {
            title: 'Test Mapping Course',
            description: 'Testing visual maps',
            teacher: new mongoose.Types.ObjectId(),
            category: 'HOME TUITION',
            price: 50,
            location: {
                lat: 24.8607,
                lng: 67.0011,
                address: 'Karachi, Pakistan'
            }
        };

        const course = new Course(courseData);
        expect(course.location.lat).toBe(24.8607);
        expect(course.location.lng).toBe(67.0011);
        expect(course.location.address).toBe('Karachi, Pakistan');
    });

    it('should use default coordinates if none provided', () => {
        const course = new Course({
            title: 'No Location Course',
            description: 'Testing defaults',
            teacher: new mongoose.Types.ObjectId(),
            category: 'LIVE VIRTUAL',
            price: 10
        });

        // Default Karachi coordinates from model
        expect(course.location.lat).toBe(24.8607);
        expect(course.location.lng).toBe(67.0011);
    });
});
