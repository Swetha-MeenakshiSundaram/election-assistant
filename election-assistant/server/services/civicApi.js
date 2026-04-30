/**
 * In a real-world scenario, this would call the Google Civic Information API.
 * For this hackathon, to avoid requiring the user to have a specific API key
 * for Google Civic, we will mock the responses, demonstrating how the agent
 * interacts with external data sources.
 */

async function getPollingLocation({ address }) {
    console.log(`[Tool Call] Fetching polling location for: ${address}`);
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 600));

    // Mock data
    if (address.toLowerCase().includes('atlanta') || address.toLowerCase().includes('ga')) {
        return {
            status: "success",
            locationName: "Central Library Voting Center",
            address: "1 Margaret Mitchell Sq, Atlanta, GA 30303",
            hours: "7:00 AM - 7:00 PM",
            coordinates: { lat: 33.7578, lng: -84.3888 }
        };
    }

    return {
        status: "success",
        locationName: "Local County Courthouse",
        address: "100 Main St, Your City, ST 12345",
        hours: "8:00 AM - 6:00 PM"
    };
}

async function getStateDeadlines({ stateCode }) {
    console.log(`[Tool Call] Fetching deadlines for state: ${stateCode}`);
    await new Promise(resolve => setTimeout(resolve, 400));

    // Mock timeline data
    return {
        state: stateCode.toUpperCase(),
        deadlines: [
            { event: "Voter Registration Deadline", date: "October 7, 2026", status: "upcoming" },
            { event: "Early Voting Begins", date: "October 15, 2026", status: "upcoming" },
            { event: "Absentee Ballot Request Deadline", date: "October 25, 2026", status: "upcoming" },
            { event: "Election Day", date: "November 3, 2026", status: "upcoming" }
        ]
    };
}

module.exports = {
    getPollingLocation,
    getStateDeadlines
};
