
import os
import re


EMAIL_PATTERN = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z]{2,})+$"
)


from flask import Flask, render_template, redirect, url_for, request, flash, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_login import (
    LoginManager, UserMixin, login_user,
    login_required, logout_user, current_user
)
from werkzeug.security import generate_password_hash, check_password_hash
from email_validator import validate_email, EmailNotValidError

app = Flask(__name__)

secret_key = os.environ.get("SECRET_KEY")

if not secret_key and os.environ.get("RENDER"):
    raise RuntimeError("SECRET_KEY is required on Render.")

app.config["SECRET_KEY"] = secret_key or "local-development-only-change-me"

database_url = os.environ.get("DATABASE_URL")

if database_url:
    if database_url.startswith("postgres://"):
        database_url = database_url.replace(
            "postgres://", "postgresql+psycopg://", 1
        )
    elif database_url.startswith("postgresql://"):
        database_url = database_url.replace(
            "postgresql://", "postgresql+psycopg://", 1
        )

    app.config["SQLALCHEMY_DATABASE_URI"] = database_url
else:
    # Local development database
    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///freshmart.db"

app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
app.config["SQLALCHEMY_ENGINE_OPTIONS"] = {
    "pool_pre_ping": True
}

db = SQLAlchemy(app)

login_manager = LoginManager(app)
login_manager.login_view = "login"
login_manager.login_message = "Please log in to continue."


# ---------------- DATABASE MODELS ----------------

class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(10), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    is_admin = db.Column(db.Boolean, default=False)

    addresses = db.relationship(
        "Address", backref="user", cascade="all, delete-orphan"
    )


class Address(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    label = db.Column(db.String(30), nullable=False)
    full_address = db.Column(db.Text, nullable=False)
    city = db.Column(db.String(80), nullable=False)
    pincode = db.Column(db.String(6), nullable=False)



class Product(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    sku = db.Column(db.String(80), unique=True, nullable=True)
    name = db.Column(db.String(120), nullable=False)
    brand = db.Column(db.String(80))
    price = db.Column(db.Float, nullable=False)
    stock = db.Column(db.Integer, default=100)
    image = db.Column(db.String(255))


class CartItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    product_id = db.Column(db.Integer, db.ForeignKey("product.id"), nullable=False)
    quantity = db.Column(db.Integer, default=1, nullable=False)


class Order(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("user.id"), nullable=False)
    address_snapshot = db.Column(db.Text, nullable=False)
    total = db.Column(db.Float, nullable=False)
    status = db.Column(db.String(30), default="Placed")
    created_at = db.Column(db.DateTime, server_default=db.func.now())

    items = db.relationship(
        "OrderItem", backref="order", cascade="all, delete-orphan"
    )


class OrderItem(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey("order.id"), nullable=False)
    product_name = db.Column(db.String(120), nullable=False)
    price = db.Column(db.Float, nullable=False)
    quantity = db.Column(db.Integer, nullable=False)


# ---------------- LOGIN ----------------

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))


# ---------------- HOME ----------------

@app.route("/")
def home():
    if not current_user.is_authenticated:
        return redirect(url_for("login"))
    return render_template("index.html")


# ---------------- REGISTER ----------------

@app.route("/register", methods=["GET", "POST"])
def register():

    if current_user.is_authenticated:
        return redirect(url_for("home"))

    if request.method == "POST":
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip().lower()
        phone = request.form.get("phone", "").strip()
        password = request.form.get("password", "")

        # Accept letters, spaces, hyphens and apostrophes only
        name_parts = re.split(r"[ '-]", name)
        if (
            not name
            or not all(part.isalpha() for part in name_parts)
            or any(not part for part in name_parts)
        ):
            flash("Name must contain alphabets only.", "error")
            return redirect(url_for("register"))

        # Exactly 10 digits
        if not re.fullmatch(r"[0-9]{10}", phone):
            flash("Phone number must contain exactly 10 digits.", "error")
            return redirect(url_for("register"))

        # Password length: 6 to 8 characters
        if not 6 <= len(password) <= 8:
            flash("Password must contain 6 to 8 characters.", "error")
            return redirect(url_for("register"))

        
        # Accept only approved email providers
        allowed_domains = {
            "gmail.com",
            "googlemail.com",
            "outlook.com",
            "hotmail.com",
            "live.com",
            "yahoo.com",
            "icloud.com",
            "proton.me",
            "protonmail.com"
        }
        
        try:
            valid_email = validate_email(
                email, check_deliverability=False
            )
            email = valid_email.normalized

            email_domain = email.rsplit("@", 1)[1].lower()

            if email_domain not in allowed_domains:
                flash(
                    "Please use Gmail, Outlook, Yahoo or another supported email provider.",
                    "error"
                )
                return redirect(url_for("register"))
            

        except EmailNotValidError:
            flash("Please enter a valid email address.", "error")
            return redirect(url_for("register"))


        if User.query.filter_by(email=email).first():
            flash("This email is already registered. Please log in.", "error")
            return redirect(url_for("register"))

        if User.query.filter_by(phone=phone).first():
            flash("This phone number is already registered.", "error")
            return redirect(url_for("register"))

        user = User(
            name=name,
            email=email,
            phone=phone,
            password_hash=generate_password_hash(password)
        )

        db.session.add(user)
        db.session.commit()

        flash("Your account has been created. Please log in.", "success")
        return redirect(url_for("login"))

    return render_template("register.html")


# ---------------- LOGIN ----------------

@app.route("/login", methods=["GET", "POST"])
def login():

    if current_user.is_authenticated:
        return redirect(url_for("home"))

    if request.method == "POST":
        email = request.form.get("email", "").strip().lower()
        password = request.form.get("password", "")

        user = User.query.filter_by(email=email).first()

        if user and check_password_hash(user.password_hash, password):
            login_user(user, remember=True)
            flash("Welcome back to FreshMart!", "success")

            next_page = request.args.get("next")
            if next_page and next_page.startswith("/") and not next_page.startswith("//"):
                return redirect(next_page)

            return redirect(url_for("home"))

        flash("Incorrect email or password.", "error")

    return render_template("login.html")


# ---------------- LOGOUT ----------------

@app.route("/logout")
@login_required
def logout():
    logout_user()
    flash("You have been logged out.", "success")
    return redirect(url_for("login"))


# ---------------- PROFILE ----------------


@app.route("/profile")
@login_required
def profile():
    
    addresses = Address.query.filter_by(
        user_id=current_user.id
    ).all()

    orders = Order.query.filter_by(
        user_id=current_user.id
    ).order_by(Order.created_at.desc()).all()

    return render_template(
        "profile.html",
        addresses=addresses,
        orders=orders
    )


# ---------------- ADDRESS MANAGEMENT ----------------

@app.route("/addresses", methods=["POST"])
@login_required
def add_address():
    label = request.form.get("label", "").strip()
    full_address = request.form.get("full_address", "").strip()
    city = request.form.get("city", "").strip()
    pincode = request.form.get("pincode", "").strip()

    if label not in ["Home", "Work", "Other"]:
        flash("Please select a valid address type.", "error")
        return redirect(url_for("profile"))

    if not full_address or not city:
        flash("Please complete all address fields.", "error")
        return redirect(url_for("profile"))

    if not re.fullmatch(r"[0-9]{6}", pincode):
        flash("PIN code must contain exactly 6 digits.", "error")
        return redirect(url_for("profile"))

    address = Address(
        user_id=current_user.id,
        label=label,
        full_address=full_address,
        city=city,
        pincode=pincode
    )

    db.session.add(address)
    db.session.commit()

    flash("Delivery address saved successfully.", "success")
    return redirect(url_for("profile"))


@app.route("/addresses/<int:address_id>/delete", methods=["POST"])
@login_required
def delete_address(address_id):
    address = Address.query.filter_by(
        id=address_id,
        user_id=current_user.id
    ).first_or_404()

    db.session.delete(address)
    db.session.commit()

    flash("Address deleted successfully.", "success")
    return redirect(url_for("profile"))


@app.route("/account")
@login_required
def account():
    return redirect(url_for("profile"))


# ---------------- ADMIN ----------------

@app.route("/admin")
@login_required
def admin_dashboard():

    if not current_user.is_admin:
        flash("You are not authorized to access the admin dashboard.", "error")
        return redirect(url_for("home"))

    users = User.query.count()
    products = Product.query.count()
    orders = Order.query.order_by(Order.created_at.desc()).all()

    return render_template(
        "admin.html",
        users=users,
        products=products,
        orders=orders
    )


# ---------------- INITIAL PRODUCT CATALOGUE ----------------

@app.route("/api/catalogue/seed", methods=["POST"])
@login_required
def seed_catalogue():
    # Never overwrite an existing catalogue.
    if Product.query.count() > 0:
        return {"success": True, "message": "Catalogue already exists."}

    data = request.get_json(silent=True)

    if not isinstance(data, list) or not data:
        return {"success": False, "message": "Invalid catalogue."}, 400

    if len(data) > 200:
        return {"success": False, "message": "Catalogue is too large."}, 400

    seen_skus = set()
    new_products = []

    for item in data:
        if not isinstance(item, dict):
            return {"success": False, "message": "Invalid product."}, 400

        sku = str(item.get("sku", "")).strip()
        name = str(item.get("name", "")).strip()
        brand = str(item.get("brand", "")).strip()
        category = str(item.get("category", "")).strip()

        try:
            price = float(item.get("price"))
        except (TypeError, ValueError):
            return {"success": False, "message": "Invalid product price."}, 400

        if (
            not sku or len(sku) > 80
            or not name or len(name) > 120
            or price <= 0
            or sku in seen_skus
        ):
            return {"success": False, "message": "Invalid or duplicate product."}, 400

        seen_skus.add(sku)

        new_products.append(Product(
            sku=sku,
            name=name,
            brand=brand[:80],
            price=price,
            stock=100,
            image=None
        ))

    try:
        db.session.add_all(new_products)
        db.session.commit()
    except Exception:
        db.session.rollback()
        app.logger.exception("Could not seed FreshMart catalogue.")
        return {"success": False, "message": "Could not save catalogue."}, 500

    return {
        "success": True,
        "message": f"{len(new_products)} products added."
    }

@app.route("/api/cart", methods=["GET"])
@login_required
def get_cart():
    items = CartItem.query.filter_by(user_id=current_user.id).all()

    cart = []

    for item in items:
        product = db.session.get(Product, item.product_id)

        if product:
            cart.append({
                "sku": product.sku,
                "name": product.name,
                "brand": product.brand,
                "price": product.price,
                "quantity": item.quantity
            })

    return jsonify({"success": True, "cart": cart})


@app.route("/api/cart/items", methods=["POST"])
@login_required
def add_cart_item():
    data = request.get_json(silent=True) or {}
    sku = str(data.get("sku", ""))
    quantity = data.get("quantity", 1)

    if not isinstance(quantity, int) or quantity < 1:
        return jsonify({"success": False, "message": "Invalid quantity"}), 400

    product = Product.query.filter_by(sku=sku).first()

    if not product:
        return jsonify({"success": False, "message": "Product not found"}), 404

    item = CartItem.query.filter_by(
        user_id=current_user.id,
        product_id=product.id
    ).first()

    if item:
        item.quantity += quantity
    else:
        item = CartItem(
            user_id=current_user.id,
            product_id=product.id,
            quantity=quantity
        )
        db.session.add(item)

    db.session.commit()

    return jsonify({"success": True})


@app.route("/api/cart/items/<string:sku>", methods=["PUT", "DELETE"])
@login_required
def update_cart_item(sku):
    product = Product.query.filter_by(sku=sku).first()

    if not product:
        return jsonify({"success": False, "message": "Product not found"}), 404

    item = CartItem.query.filter_by(
        user_id=current_user.id,
        product_id=product.id
    ).first()

    if not item:
        return jsonify({"success": False, "message": "Cart item not found"}), 404

    if request.method == "DELETE":
        db.session.delete(item)
    else:
        data = request.get_json(silent=True) or {}
        quantity = data.get("quantity")

        if not isinstance(quantity, int) or quantity < 1:
            return jsonify({"success": False, "message": "Invalid quantity"}), 400

        item.quantity = quantity

    db.session.commit()
    return jsonify({"success": True})


@app.route("/api/cart", methods=["DELETE"])
@login_required
def clear_cart():
    CartItem.query.filter_by(user_id=current_user.id).delete()
    db.session.commit()
    return jsonify({"success": True})

# ---------------- CREATE DATABASE ----------------


with app.app_context():
    db.create_all()

if __name__ == "__main__":
    app.run(debug=True)
