import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { runSeed } from '../scripts/seedData.js';

const app = createApp();

describe('FoodRate – Rate Every Bite API Integration Tests', () => {
  let customerToken = '';
  let ownerToken = '';
  let adminToken = '';
  let sampleFoodId = '';
  let sampleRestaurantId = '';
  let createdReviewId = '';
  let createdRestaurantId = '';
  let createdFoodId = '';

  before(async () => {
    await connectDatabase(true);
    await runSeed(true);
  });

  after(async () => {
    await disconnectDatabase();
  });

  it('should return health status and seeded Paradise Restaurant with dynamic dish ratings', async () => {
    const health = await request(app).get('/api/health').expect(200);
    assert.equal(health.body.status, 'ok');

    const restRes = await request(app)
      .get('/api/restaurants?q=Paradise')
      .expect(200);
    assert.ok(restRes.body.restaurants.length >= 1);
    const paradise = restRes.body.restaurants[0];
    sampleRestaurantId = paradise._id;
    assert.equal(paradise.name, 'Paradise Restaurant');
    assert.ok(paradise.overallFoodRating > 4);
    assert.ok(paradise.totalReviews >= 30);

    const detailRes = await request(app)
      .get(`/api/restaurants/${sampleRestaurantId}?dishSort=rating`)
      .expect(200);
    const biryani = detailRes.body.dishes.find(
      (d: { name: string }) => d.name === 'Chicken Biryani'
    );
    assert.ok(biryani);
    assert.equal(biryani.averageRating, 4.8);
    assert.equal(biryani.totalRatings, 10);
    sampleFoodId = biryani._id;
  });

  it('should register, login, and return authenticated user profile', async () => {
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Foodie',
        email: 'foodie.test@example.com',
        password: 'Password123',
        role: 'customer',
        city: 'Hyderabad',
      })
      .expect(201);

    assert.ok(regRes.body.token);
    customerToken = regRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    assert.equal(meRes.body.user.email, 'foodie.test@example.com');
    assert.equal(meRes.body.user.role, 'customer');
  });

  it('should create a dish review, prevent duplicates, recalculate ratings, allow edit & delete', async () => {
    // 1. Create review with 1 star to verify average drops dynamically from 4.8
    const createRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        foodItemId: sampleFoodId,
        rating: 1,
        subRatings: {
          taste: 2,
          quantity: 1,
          presentation: 2,
          valueForMoney: 1,
        },
        comment: 'Too salty on this particular batch.',
      })
      .expect(201);

    createdReviewId = createRes.body.review._id;

    // 2. Duplicate review by same user on same dish must be rejected with 409
    await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        foodItemId: sampleFoodId,
        rating: 5,
        subRatings: {
          taste: 5,
          quantity: 5,
          presentation: 5,
          valueForMoney: 5,
        },
        comment: 'Trying duplicate review.',
      })
      .expect(409);

    // 3. Check recalculated average (48 + 1 = 49 / 11 = 4.5)
    const afterCreate = await request(app)
      .get(`/api/foods/${sampleFoodId}`)
      .expect(200);
    assert.equal(afterCreate.body.food.totalRatings, 11);
    assert.equal(afterCreate.body.food.averageRating, 4.5);

    // 4. Edit review to 5 stars -> (48 + 5 = 53 / 11 = 4.8)
    await request(app)
      .patch(`/api/reviews/${createdReviewId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        rating: 5,
        comment: 'Actually tried fresh batch and it was 5-star amazing!',
      })
      .expect(200);

    const afterEdit = await request(app)
      .get(`/api/foods/${sampleFoodId}`)
      .expect(200);
    assert.equal(afterEdit.body.food.averageRating, 4.8);

    // 5. Delete review -> back to 10 ratings
    await request(app)
      .delete(`/api/reviews/${createdReviewId}`)
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);

    const afterDelete = await request(app)
      .get(`/api/foods/${sampleFoodId}`)
      .expect(200);
    assert.equal(afterDelete.body.food.totalRatings, 10);
  });

  it('should toggle favourites for restaurant and dish', async () => {
    const toggleOn = await request(app)
      .post('/api/favourites/toggle')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        targetType: 'food',
        restaurantId: sampleRestaurantId,
        foodItemId: sampleFoodId,
      })
      .expect(201);
    assert.equal(toggleOn.body.favourited, true);

    const favList = await request(app)
      .get('/api/favourites')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(200);
    assert.equal(favList.body.foods.length, 1);

    const toggleOff = await request(app)
      .post('/api/favourites/toggle')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        targetType: 'food',
        restaurantId: sampleRestaurantId,
        foodItemId: sampleFoodId,
      })
      .expect(200);
    assert.equal(toggleOff.body.favourited, false);
  });

  it('should enforce role-based access and let owners manage kitchens & respond without altering ratings', async () => {
    // Customer cannot access owner dashboard
    await request(app)
      .get('/api/owner/dashboard')
      .set('Authorization', `Bearer ${customerToken}`)
      .expect(403);

    // Login demo owner
    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'owner@foodrate.demo', password: 'Demo@123' })
      .expect(200);
    ownerToken = ownerLogin.body.token;

    // Owner creates restaurant
    const restRes = await request(app)
      .post('/api/restaurants')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        name: 'Spice Route Kitchen',
        description: 'Authentic coastal and Hyderabadi dishes.',
        cuisines: ['Indian', 'Hyderabadi'],
        address: 'Jubilee Hills Road 36',
        city: 'Hyderabad',
        latitude: 17.431,
        longitude: 78.407,
        coverImage: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
      })
      .expect(201);
    createdRestaurantId = restRes.body.restaurant._id;

    // Owner creates dish
    const foodRes = await request(app)
      .post('/api/foods')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        restaurantId: createdRestaurantId,
        name: 'Guntur Chicken Fry',
        description: 'Spicy roasted chicken tossed in freshly ground Guntur chillies.',
        category: 'Starters',
        cuisine: 'Indian',
        price: 320,
        image: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?auto=format&fit=crop&w=900&q=80',
        isVeg: false,
      })
      .expect(201);
    createdFoodId = foodRes.body.food._id;

    // Owner updates price, and attempts to inject fake averageRating (must be ignored!)
    const patchRes = await request(app)
      .patch(`/api/foods/${createdFoodId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        price: 350,
        averageRating: 5,
      })
      .expect(200);
    assert.equal(patchRes.body.food.price, 350);
    assert.equal(patchRes.body.food.averageRating, 0);

    // Customer reviews the new dish, then owner responds
    const revRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        foodItemId: createdFoodId,
        rating: 4,
        subRatings: {
          taste: 5,
          quantity: 4,
          presentation: 4,
          valueForMoney: 4,
        },
        comment: 'Awesome spicy kick!',
      })
      .expect(201);

    const respondRes = await request(app)
      .post(`/api/reviews/${revRes.body.review._id}/respond`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ text: 'Thank you for trying our Guntur Chicken Fry!' })
      .expect(200);
    assert.equal(
      respondRes.body.review.ownerResponse.text,
      'Thank you for trying our Guntur Chicken Fry!'
    );
  });

  it('should support GPS geospatial search, leaderboards, and admin moderation', async () => {
    const geoRes = await request(app)
      .get('/api/restaurants?lat=17.4417&lng=78.4870&radiusKm=20&sort=nearest')
      .expect(200);
    assert.ok(geoRes.body.restaurants.length >= 1);
    assert.equal(typeof geoRes.body.restaurants[0].distanceKm, 'number');

    const lbRes = await request(app)
      .get('/api/leaderboards?type=chicken-biryani&city=Hyderabad')
      .expect(200);
    assert.ok(lbRes.body.entries.length >= 1);
    assert.equal(lbRes.body.entries[0].name, 'Chicken Biryani');

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@foodrate.demo', password: 'Demo@123' })
      .expect(200);
    adminToken = adminLogin.body.token;

    const overviewRes = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
    assert.ok(overviewRes.body.stats.totalRestaurants >= 12);
    assert.ok(overviewRes.body.stats.realReviewsCount >= 1);
  });
});
