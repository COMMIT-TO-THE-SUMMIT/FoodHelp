import type { DemoUser, FoodPost } from "@/types";

export function foodClaimedOwnerTemplate({
  food,
  ngo,
  restaurant,
}: {
  food: FoodPost;
  ngo: DemoUser;
  restaurant: DemoUser;
}): string {
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: #ffffff; padding: 28px 24px; text-align: center;">
        <h2 style="margin: 0; font-size: 22px; font-weight: 700;">NGO Pickup Scheduled!</h2>
        <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">Making a difference, one meal at a time</p>
      </div>
      <div style="padding: 24px; color: #1f2937;">
        <p style="margin: 0 0 14px;">Hello <b>${restaurant.name}</b>,</p>
        <p style="margin: 0 0 18px;"><b style="color: #16a34a;">${ngo.name}</b> has claimed pickup for your surplus donation <b>${food.food_name}</b> and will confirm the collected meal count upon pickup.</p>
        <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 14px; border-radius: 8px; margin-bottom: 18px;">
          <p style="margin: 0 0 6px;"><b>Food Item:</b> ${food.food_name}</p>
          <p style="margin: 0 0 6px;"><b>Currently Available:</b> ${food.remaining_quantity} of ${food.total_quantity} meals</p>
          <p style="margin: 0 0 6px;"><b>Dietary & Storage:</b> ${food.dietary_type} · ${food.storage_type}</p>
          <p style="margin: 0;"><b>Expiry:</b> ${new Date(food.expiry_time).toLocaleString()}</p>
        </div>
        <a href="https://www.openstreetmap.org/?mlat=${food.latitude}&mlon=${food.longitude}#map=16/${food.latitude}/${food.longitude}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 10px 20px; background: #16a34a; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600;">View Pickup Location</a>
      </div>
    </div>
  `;
}

export function foodClaimedNgoTemplate({
  food,
  restaurant,
}: {
  food: FoodPost;
  restaurant: DemoUser;
}): string {
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
      <div style="background: linear-gradient(135deg, #16a34a 0%, #22c55e 100%); color: #ffffff; padding: 28px 24px; text-align: center;">
        <h2 style="margin: 0; font-size: 22px; font-weight: 700;">Pickup Claimed!</h2>
        <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">Head to the donor and confirm meals collected</p>
      </div>
      <div style="padding: 24px; color: #1f2937;">
        <p style="margin: 0 0 14px;">You have claimed a pickup for <b>${food.food_name}</b> from <b>${restaurant.name}</b>.</p>
        <div style="background: #ecfdf5; border: 1px solid #10b981; padding: 14px; border-radius: 8px; margin-bottom: 18px;">
          <p style="margin: 0 0 6px;"><b>Available Quantity:</b> ${food.remaining_quantity} of ${food.total_quantity} meals</p>
          <p style="margin: 0 0 6px;"><b>Dietary & Storage:</b> ${food.dietary_type} · ${food.storage_type}</p>
          <p style="margin: 0 0 6px;"><b>Pickup Address:</b> ${food.address || restaurant.address}</p>
          <p style="margin: 0; color: #dc2626;"><b>Collect Before:</b> ${new Date(food.expiry_time).toLocaleString()}</p>
        </div>
        <a href="https://www.openstreetmap.org/directions?to=${food.latitude}%2C${food.longitude}" target="_blank" rel="noopener noreferrer" style="display: inline-block; padding: 10px 20px; background: #16a34a; color: #ffffff; text-decoration: none; border-radius: 8px; font-weight: 600;">Navigate to Pickup</a>
      </div>
    </div>
  `;
}

export function foodCollectedOwnerTemplate({
  food,
  ngo,
  claimedQuantity,
}: {
  food: FoodPost;
  ngo: DemoUser;
  claimedQuantity: number;
}): string {
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); color: #ffffff; padding: 28px 24px; text-align: center;">
        <h2 style="margin: 0; font-size: 22px; font-weight: 700;">Pickup Complete!</h2>
        <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">Your food has reached those in need</p>
      </div>
      <div style="padding: 24px; color: #1f2937;">
        <p style="margin: 0 0 14px;"><b>${claimedQuantity} of ${food.total_quantity}</b> meals of your donation <b>${food.food_name}</b> have been collected by <b>${ngo.name}</b>.</p>
        <p style="margin: 0 0 8px;"><b>Remaining Available:</b> ${food.remaining_quantity} meals</p>
        <p style="margin: 0;">Thank you for reducing food waste and serving the community with FoodHelp!</p>
      </div>
    </div>
  `;
}

export function foodCollectedNgoTemplate({
  food,
  restaurant,
  claimedQuantity,
}: {
  food: FoodPost;
  restaurant: DemoUser;
  claimedQuantity: number;
}): string {
  return `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: auto; background: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e5e7eb;">
      <div style="background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%); color: #ffffff; padding: 28px 24px; text-align: center;">
        <h2 style="margin: 0; font-size: 22px; font-weight: 700;">Collection Confirmed!</h2>
        <p style="margin: 6px 0 0; opacity: 0.9; font-size: 14px;">Food successfully collected</p>
      </div>
      <div style="padding: 24px; color: #1f2937;">
        <p style="margin: 0 0 14px;">Thank you for collecting <b>${claimedQuantity} of ${food.total_quantity}</b> meals of <b>${food.food_name}</b> from <b>${restaurant.name}</b>.</p>
        <p style="margin: 0;">Every rescued meal saves 0.4 kg of food and prevents 1.05 kg of CO₂ emissions.</p>
      </div>
    </div>
  `;
}
