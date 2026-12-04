export const hotel = {
    name: 'The Garden House',
    location: 'Fort Portal, Uganda',
    hours: '7:00 AM – 10:00 PM',
    wifi: 'Ask your waiter for the guest Wi-Fi access code.',
    facilities: [
        { name: 'Garden restaurant', detail: 'Breakfast, lunch and dinner in our peaceful garden.', icon: 'utensils' },
        { name: 'Guest rooms', detail: 'Speak to reception for room rates and availability.', icon: 'bed' },
        { name: 'Swimming pool', detail: 'Ask reception about access, opening times and charges.', icon: 'waves' },
        { name: 'Conferences', detail: 'Meeting space and event arrangements through reception.', icon: 'meeting' },
        { name: 'Wi-Fi', detail: 'Ask your waiter for the guest Wi-Fi access code.', icon: 'wifi' },
        { name: 'Parking', detail: 'Ask reception about parking and accessibility.', icon: 'car' },
    ],
};
export const categories = ['All', 'Breakfast', 'Main meals', 'Local dishes', 'Desserts', 'Drinks'];
export const dishes = [
    { id: 'chicken', name: 'Herb-grilled chicken', category: 'Main meals', price: 35000, description: 'Flame-grilled chicken, golden roast potatoes and seasonal garden vegetables.', ingredients: 'Chicken, potatoes, herbs, carrots, broccoli, olive oil', allergens: 'Ask about marinades and shared cooking equipment.', tags: ['Chef’s pick', 'High protein'], available: true, image: 'photo-1532550907401-a500c9a57435', art: 'chicken', minutes: 25, sides: ['Roast potatoes', 'Steamed rice', 'Fries'] },
    { id: 'pasta', name: 'Creamy mushroom pasta', category: 'Main meals', price: 28000, description: 'Silky mushroom cream sauce, parmesan and fresh herbs.', ingredients: 'Pasta, mushrooms, cream, parmesan, parsley', allergens: 'Wheat, milk. Cross-contact possible.', tags: ['New', 'Vegetarian'], available: true, image: 'photo-1473093295043-cdd812d0e601', art: 'pasta', minutes: 20, sides: ['No extra side', 'Garden salad'] },
    { id: 'tilapia', name: 'Lake Victoria tilapia', category: 'Local dishes', price: 40000, description: 'Grilled whole tilapia with lemon, matoke and fresh vegetables.', ingredients: 'Fish, lemon, matoke, vegetables', allergens: 'Fish. Cross-contact possible.', tags: ['Local favourite'], available: true, image: 'photo-1510130387422-82bed34b37e9', art: 'fish', minutes: 30, sides: ['Matoke', 'Rice', 'Fries'] },
    { id: 'breakfast', name: 'Garden breakfast', category: 'Breakfast', price: 22000, description: 'Eggs, toasted bread, avocado and fresh seasonal fruit.', ingredients: 'Eggs, wheat bread, avocado, fruit', allergens: 'Eggs, wheat. Ask about dairy.', tags: ['Morning favourite'], available: true, image: 'photo-1525351484163-7529414344d8', art: 'breakfast', minutes: 15, sides: ['Scrambled eggs', 'Fried eggs'] },
    { id: 'salad', name: 'Harvest garden salad', category: 'Main meals', price: 18000, description: 'Crisp garden greens, avocado and a light citrus dressing.', ingredients: 'Lettuce, avocado, tomatoes, cucumber, lemon', allergens: 'Ask about dressing and shared equipment.', tags: ['Vegetarian'], available: true, image: 'photo-1546069901-ba9599a7e63c', art: 'salad', minutes: 12, sides: ['No extra side', 'Toast'] },
    { id: 'juice', name: 'Fresh passion juice', category: 'Drinks', price: 7000, description: 'Chilled, freshly prepared passion fruit juice.', ingredients: 'Passion fruit, water, optional sugar', allergens: 'Ask staff if you have fruit allergies.', tags: ['Fresh'], available: true, image: 'photo-1600271886742-f049cd451bba', art: 'juice', minutes: 5, sides: ['No ice', 'With ice'] },
    { id: 'cake', name: 'Chocolate indulgence', category: 'Desserts', price: 15000, description: 'Rich chocolate cake with a delicate cream garnish.', ingredients: 'Chocolate, flour, eggs, butter, cream', allergens: 'Wheat, milk, eggs. May contain nuts.', tags: ['Sweet treat'], available: true, image: 'photo-1578985545062-69928b1d9587', art: 'cake', minutes: 10, sides: ['No extra side', 'Cream'] },
    { id: 'matoke', name: 'Traditional matoke & beef', category: 'Local dishes', price: 26000, description: 'Slow-cooked beef stew served with soft matoke.', ingredients: 'Beef, green bananas, tomatoes, onions, spices', allergens: 'Ask staff about seasoning and shared equipment.', tags: ['Local favourite'], available: true, image: '', art: 'stew', minutes: 25, sides: ['Matoke', 'Rice'] },
    { id: 'coffee', name: 'Ugandan coffee', category: 'Drinks', price: 9000, description: 'Locally inspired coffee, freshly brewed to order.', ingredients: 'Coffee, optional milk', allergens: 'Milk if added.', tags: [], available: true, image: 'photo-1501339847302-ac426a4a7cbb', art: 'coffee', minutes: 5, sides: ['Black', 'With milk'] },
];
export const promotions = [
    { id: 'new-pasta', title: 'A little taste of something new', description: '15% off our creamy mushroom pasta.', percent: 15, dishId: 'pasta', active: true, start: '', end: '', minSpend: 0 },
    { id: 'happy-hour', title: 'Happy hour', description: '20% off fresh passion juice from 4–6 PM.', percent: 20, dishId: 'juice', active: true, start: '', end: '', minSpend: 0, hours: [16, 18] },
    { id: 'weekend', title: 'Weekend together', description: '10% off your meal on Saturday and Sunday when you spend UGX 100,000.', percent: 10, dishId: '', active: true, start: '', end: '', minSpend: 100000, days: [0, 6] },
];
export const statusSteps = ['Received', 'Confirmed', 'Preparing', 'Ready to serve', 'Served'];
export const paymentMethods = ['MTN Mobile Money', 'Airtel Money', 'Visa / Mastercard', 'Cash', 'Charge to room'];
export const roles = ['Manager', 'Administrator', 'Chef', 'Waiter', 'Cashier'];
