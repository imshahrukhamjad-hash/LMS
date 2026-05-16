const axios = require('axios');

// Get a fresh Zoom access token using Server-to-Server OAuth
const getZoomToken = async () => {
    const { ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET } = process.env;

    if (!ZOOM_ACCOUNT_ID || !ZOOM_CLIENT_ID || !ZOOM_CLIENT_SECRET) {
        throw new Error('Zoom credentials missing in .env (ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET)');
    }

    const credentials = Buffer.from(`${ZOOM_CLIENT_ID}:${ZOOM_CLIENT_SECRET}`).toString('base64');

    const response = await axios.post(
        `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${ZOOM_ACCOUNT_ID}`,
        {},
        {
            headers: {
                Authorization: `Basic ${credentials}`,
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        }
    );

    return response.data.access_token;
};

// Create a Zoom meeting and return join/start URLs
const createZoomMeeting = async ({ topic, scheduledAt, duration = 60 }) => {
    const token = await getZoomToken();

    // With Server-to-Server OAuth, 'me' doesn't work. We must fetch the platform owner's user ID first.
    let hostUserId = 'me';
    try {
        const usersResponse = await axios.get('https://api.zoom.us/v2/users', {
            headers: { Authorization: `Bearer ${token}` }
        });
        if (usersResponse.data.users && usersResponse.data.users.length > 0) {
            hostUserId = usersResponse.data.users[0].id;
        }
    } catch (err) {
        console.error('❌ Zoom API Error (GET /users):', err.response?.data || err.message);
        throw new Error('Zoom API failed to fetch users. You probably forgot to add the "user:read:admin" scope in your Zoom App!');
    }

    try {
        const response = await axios.post(
            `https://api.zoom.us/v2/users/${hostUserId}/meetings`,
            {
                topic,
                type: 2, // Scheduled meeting
                start_time: new Date(scheduledAt).toISOString(),
                duration,
                timezone: 'UTC',
                settings: { join_before_host: false, participant_video: true, host_video: true, waiting_room: false }
            },
            {
                headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
            }
        );

        return {
            meetingId: response.data.id,
            joinUrl: response.data.join_url,
            startUrl: response.data.start_url
        };
    } catch (err) {
        console.error('❌ Zoom API Error (POST /meetings):', err.response?.data || err.message);
        throw new Error('Zoom API failed to create meeting. Check meeting:write:admin scope.');
    }
};



// Delete a Zoom meeting
const deleteZoomMeeting = async (meetingId) => {
    try {
        const token = await getZoomToken();
        await axios.delete(`https://api.zoom.us/v2/meetings/${meetingId}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
    } catch (err) {
        // Non-fatal - meeting may already be ended/deleted
        console.warn('Could not delete Zoom meeting:', err.message);
    }
};

// Get meeting participant report
const getMeetingParticipants = async (meetingId) => {
    try {
        const token = await getZoomToken();
        // Zoom Report API for meeting participants
        // Note: This API requires the meeting to have started or ended.
        const response = await axios.get(
            `https://api.zoom.us/v2/report/meetings/${meetingId}/participants`,
            {
                params: { page_size: 300 },
                headers: { Authorization: `Bearer ${token}` }
            }
        );
        return response.data.participants || [];
    } catch (err) {
        console.error('❌ Zoom API Error (GET /report/participants):', err.response?.data || err.message);
        // If it's a 404, the meeting might not have data yet (too early)
        if (err.response?.status === 404) return [];
        throw err;
    }
};

module.exports = { createZoomMeeting, deleteZoomMeeting, getMeetingParticipants };
