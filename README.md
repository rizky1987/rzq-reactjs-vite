# 🚀 Application Installation Guide

Follow these steps to set up and run the application on your local machine using Docker.

---

## 🛠️ Prerequisites & Installation Steps

### Step 1: Download Docker
Before running the application, you need to have Docker Desktop installed on your machine. Download the appropriate installer for your Operating System (Windows, macOS, or Linux) from the official website:
👉 [Download Docker Desktop](https://www.docker.com/products/docker-desktop/)

### Step 2: Install Docker
* **Windows/macOS:** Run the downloaded installer (`.exe` or `.dmg`) and follow the on-screen instructions. Make sure to enable **WSL 2** features if prompted on Windows.
* **Linux:** Follow the post-installation steps to ensure your user has permission to run Docker commands without `sudo`.
* Open Docker Desktop to ensure the Docker daemon is running in the background.

### Step 3: Clone the Repository
Open your terminal or command prompt, navigate to your desired working directory, and run the following command to clone the project repository:

```bash
git clone https://github.com/rizky1987/rzq-reactjs-vite.git
```
### Step 4: Navigate into the project folder
```bash
cd rzq-reactjs-vite
```
### Step 5: Run the Application with Docker Compose
```bash
cd docker compose up
```
Slow down and wait for the compilation and database initialization to complete. You will know the application is ready when the logs stop scrolling and look similar to the image below:
![Teks Alternatif](./application.png)

### Step 6: Access the Application
Once the containers are up and running, open your favorite web browser and navigate to:
```bash
http://localhost:3000/login
```

🛑 Stopping the Application
To stop the containers and shut down the services safely, press Ctrl + C in the terminal where Docker is running, or run the following command in a new terminal inside the project directory:

```bash
docker compose down
```


