const request = require('supertest');
const express = require('express');
const mongoose = require('mongoose');

// Mock original modules before importing app
jest.mock('../middleware/auth', () => ({
    auth: (req, res, next) => {
        req.user = { 
            _id: new mongoose.Types.ObjectId(), 
            role: 'teacher', 
            isApproved: true,
            unlockedCategories: [{ name: 'HOME TUITION', licenseExpiry: new Date(Date.now() + 100000), activeCategory: 'HOME TUITION' }],
            activeCategory: 'HOME TUITION'
        };
        next();
    },
    teacherAuth: (req, res, next) => next(),
    adminAuth: (req, res, next) => next(),
}));

// Mock Course model to avoid real DB connection in this specific test
const Course = require('../modules/course/model');
jest.spyOn(Course.prototype, 'save').mockImplementation(function() {
    return Promise.resolve(this);
});

const app = require('../server');

describe('Course API - Location Integration', () => {
    it('should receive and process location object as JSON string', async () => {
        const locationData = {
            lat: 25.0,
            lng: 67.5,
            address: 'Test API Address'
        };

        const response = await request(app)
            .post('/course')
            .field('title', 'API Test Course')
            .field('description', 'Testing API location')
            .field('category', 'HOME TUITION')
            .field('price', '99.99')
            .field('location', JSON.stringify(locationData));

        expect(response.status).toBe(201);
        expect(response.body.course.location.lat).toBe(25.0);
        expect(response.body.course.location.address).toBe('Test API Address');
    });
});
